import type { LocationFix } from './location';
import { matchPosition, prepareGeometry } from './navigationGeometry';
import { endpointWarningMeters, previewRoute, type RoutePreview } from './routePlanning';
import { distanceBetween } from '../types/distance';
import { isCoordinate, type RouteStep, type RoutingProvider } from '../types/route';

export const maxFixAgeMs = 8_000;
export type NavigationStatus = 'idle' | 'navigating' | 'rerouting' | 'paused' | 'arrived' | 'error';
export type Guidance = { step: RouteStep; meters: number };
export type NotificationMode = 'minimal' | 'standard' | 'detailed';
export type TurnReading = { guidance: Guidance; following?: Guidance; speed?: number };
export type NavigationState = {
  status: NavigationStatus;
  route?: RoutePreview;
  reliable: boolean;
  progressMeters?: number;
  remaining?: number;
  seconds?: number;
  eta?: number;
  speed?: number;
  heading?: number;
  current?: RouteStep;
  next?: Guidance;
};
export type NavigationEvent = {
  id: string;
  reason: 'start' | 'turn' | 'reroute' | 'arrival';
  guidance?: Guidance;
  threshold?: number;
  stage?: 'early' | 'far' | 'near';
  routeId: string;
};

export type NavigationCheckpoint = {
  state: NavigationState;
  session: number;
  revision: number;
  progress: number;
  confirmedStep: number;
  viaPending: boolean;
  latestTime: number;
  sent: string[];
  lastRequest: number | null;
  retryAt: number;
  failures: number;
  needsNewRoute: boolean;
};

export function createNavigation({
  provider, update, notify, clearNotifications = () => [], notificationMode = () => 'standard', now = Date.now, cooldownMs = 15_000,
}: {
  provider: RoutingProvider;
  update: (state: NavigationState) => void;
  notify: (event: NavigationEvent, stillValid: () => boolean, readTurn: () => TurnReading | undefined) => void;
  clearNotifications?: () => string[];
  notificationMode?: () => NotificationMode;
  now?: () => number;
  cooldownMs?: number;
}) {
  const cooldown = Number.isFinite(cooldownMs) ? Math.max(15_000, cooldownMs) : 15_000;
  let state: NavigationState = { status: 'idle', reliable: false };
  let geometry = prepareGeometry({ paths: [], steps: [], distanceMeters: 0, durationSeconds: 0 });
  let progress = 0;
  let latestTime = 0;
  let lastAccepted = 0;
  let lastRequest = -Infinity;
  let retryAt = 0;
  let failures = 0;
  let offRoute = 0;
  let offSince = 0;
  let arrival = 0;
  let revision = 0;
  let session = 0;
  let pending: AbortController | undefined;
  let sent = new Set<string>();
  let confirmedStep = 0;
  let candidateStep = 0;
  let confirmations = 0;
  let needsNewRoute = false;
  let deliveryEpoch = 0;
  let viaPending = false;
  let viaOffset: number | undefined;
  let following: Guidance | undefined;
  let lastEstimate: Pick<NavigationState, 'remaining' | 'seconds'> = {};
  let resumedAt = 0;

  function publish(value: NavigationState) {
    state = value.route ? { ...value, progressMeters: value.status === 'arrived' ? geometry.length : progress } : value;
    update(state);
  }

  function install(route: RoutePreview) {
    geometry = prepareGeometry(route);
    viaPending = Boolean(route.via);
    viaOffset = route.via ? geometry.segments.find((segment) => segment.leg === 1)?.offset : undefined;
    progress = 0;
    latestTime = 0;
    lastAccepted = 0;
    lastEstimate = {};
    resumedAt = 0;
    offRoute = 0;
    arrival = 0;
    confirmedStep = 0;
    candidateStep = 0;
    confirmations = 0;
    revision++;
    publish({ status: 'navigating', reliable: false, route });
  }

  function emit(reason: NavigationEvent['reason'], suffix = reason as string, guidance?: Guidance, threshold?: number, stage?: NavigationEvent['stage']) {
    const routeId = `${session}:${revision}`;
    const id = `${routeId}:${suffix}`;
    if (sent.has(id)) return false;
    sent.add(id);
    const currentSession = session;
    const currentRevision = revision;
    const issuedAt = deliveryEpoch;
    const valid = () => session === currentSession && revision === currentRevision &&
      deliveryEpoch === issuedAt &&
      (reason === 'arrival' ? state.status === 'arrived' :
        state.status === 'navigating' && (reason === 'reroute' ||
          (state.reliable && now() - lastAccepted <= maxFixAgeMs &&
            (reason !== 'turn' || (state.next?.step.id === guidance?.step.id && (state.next?.meters ?? 0) > 0)))));
    notify({ id, routeId, reason, guidance, threshold, stage }, valid,
      () => valid() && state.next ? { guidance: state.next, following, speed: state.speed } : undefined);
    return true;
  }

  async function reroute(fix: LocationFix, route: RoutePreview) {
    if (pending || now() < Math.max(lastRequest + cooldown, retryAt)) return;
    lastRequest = now();
    const request = new AbortController();
    pending = request;
    clearNotifications();
    publish({ status: 'rerouting', route, reliable: false });
    try {
      const via = viaPending ? route.via : undefined;
      const result = await provider.getRoute(fix.coordinate, route.target, request.signal, via);
      if (request.signal.aborted) return;
      const replacement = previewRoute(result, fix.coordinate, route.target, via);
      if (replacement.offsets.start > endpointWarningMeters || replacement.offsets.end > endpointWarningMeters) {
        throw new Error('Tuyến lệch điểm yêu cầu');
      }
      failures = 0;
      retryAt = 0;
      install(replacement);
      emit('reroute');
    } catch (error) {
      if (request.signal.aborted) return;
      const retryAfter = typeof error === 'object' && error && 'retryAt' in error && typeof error.retryAt === 'number'
        ? error.retryAt : 0;
      retryAt = Math.max(retryAfter, now() + Math.min(120_000, cooldown * 2 ** failures++));
      publish({ status: 'error', route, reliable: false });
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  function loseSignal() {
    deliveryEpoch++;
    for (const id of clearNotifications()) sent.delete(id);
    offRoute = 0;
    arrival = 0;
    confirmations = 0;
    if (state.reliable) publish({ ...state, reliable: false, next: undefined, current: undefined, speed: undefined, heading: undefined });
  }

  function sample(fix: LocationFix) {
    const { route, status } = state;
    if (!route || (status !== 'navigating' && status !== 'error')) return;
    const { accuracy, timestamp } = fix;
    if (!isCoordinate(fix.coordinate) || !Number.isFinite(timestamp) || timestamp > now() + 2_000 ||
        now() - timestamp > maxFixAgeMs || accuracy === null || !Number.isFinite(accuracy) ||
        accuracy < 0 || accuracy > 45) {
      loseSignal();
      return;
    }
    if (timestamp <= latestTime || timestamp < resumedAt) return;
    if (latestTime && timestamp - latestTime > maxFixAgeMs) loseSignal();
    latestTime = timestamp;

    const speed = fix.speed !== null && Number.isFinite(fix.speed) && fix.speed >= 0 ? fix.speed : undefined;
    const heading = fix.heading !== null && fix.heading >= 0 && fix.heading < 360 ? fix.heading : undefined;
    const elapsed = lastAccepted ? Math.min(8, (timestamp - lastAccepted) / 1000) : 1;
    const window = Math.max(45, (Math.min(speed ?? 13, 45) + 8) * elapsed + accuracy);
    const matched = matchPosition(geometry, fix.coordinate, progress, window, (speed ?? 0) > 3 ? heading : undefined);
    const offThreshold = 40 + accuracy * 0.5;
    if (status === 'error' || !matched || matched.distance > offThreshold) {
      arrival = 0;
      confirmations = 0;
      if (state.reliable) {
        deliveryEpoch++;
        for (const id of clearNotifications()) sent.delete(id);
        publish({ status, route, reliable: false });
      }
      if (!offRoute) offSince = timestamp;
      if (++offRoute >= 3 && timestamp - offSince >= 2_000) return reroute(fix, route);
      return;
    }
    offRoute = 0;
    // A nearby parallel road or an ambiguous position must not advance guidance.
    if (matched.distance > Math.max(10, Math.min(15, accuracy * 1.25))) {
      loseSignal();
      return;
    }
    lastAccepted = timestamp;
    if (viaPending && viaOffset !== undefined && matched.along >= viaOffset - 8) viaPending = false;
    progress = Math.max(progress, matched.along);
    const remaining = Math.max(0, geometry.length - progress);
    if (geometry.length - matched.along <= 25 && distanceBetween(fix.coordinate, route.target) <= Math.min(45, 25 + accuracy)) {
      if (++arrival >= 2) {
        clearNotifications();
        publish({ status: 'arrived', route, reliable: true, remaining: 0, seconds: 0 });
        emit('arrival');
        return;
      }
    } else arrival = 0;

    let passed = confirmedStep;
    while (passed + 1 < geometry.maneuvers.length &&
           matched.along > geometry.maneuvers[passed + 1].offset + Math.max(7, accuracy)) passed++;
    if (passed > confirmedStep) {
      confirmations = passed === candidateStep ? confirmations + 1 : 1;
      candidateStep = passed;
      if (confirmations >= 2) confirmedStep = passed;
    } else confirmations = 0;
    const maneuver = geometry.maneuvers[confirmedStep + 1];
    const next = maneuver ? { step: maneuver.step, meters: Math.max(0, maneuver.offset - progress) } : undefined;
    const after = geometry.maneuvers[confirmedStep + 2];
    following = maneuver && after && ![1, 2, 3, 4, 5, 6].includes(after.step.type)
      ? { step: after.step, meters: after.offset - maneuver.offset } : undefined;
    const seconds = geometry.length ? route.durationSeconds * remaining / geometry.length : 0;
    lastEstimate = { remaining, seconds };
    publish({ status, route, reliable: true, remaining, seconds, eta: now() + seconds * 1000, next, speed, heading,
      current: geometry.maneuvers[confirmedStep]?.step });
    if (revision === 1 && emit('start')) return;
    if (!next || !next.meters || [4, 5, 6].includes(next.step.type)) return;
    const near = Math.max(50, Math.min(90, (speed ?? 0) * 4));
    const far = Math.max(200, Math.min(350, (speed ?? 0) * 12 + ([26, 27].includes(next.step.type) ? 35 : 0)));
    if (next.meters <= near) {
      sent.add(`${session}:${revision}:${next.step.id}:early`);
      sent.add(`${session}:${revision}:${next.step.id}:far`);
      emit('turn', `${next.step.id}:near`, next, near, 'near');
    } else if (next.meters <= far && notificationMode() !== 'minimal') {
      sent.add(`${session}:${revision}:${next.step.id}:early`);
      emit('turn', `${next.step.id}:far`, next, far, 'far');
    } else if (notificationMode() === 'detailed' && next.meters <= far + 100) {
      emit('turn', `${next.step.id}:early`, next, far + 100, 'early');
    }
  }

  return {
    checkpoint(): NavigationCheckpoint {
      return {
        state, session, revision, progress, confirmedStep, viaPending, latestTime,
        sent: [...sent], lastRequest: Number.isFinite(lastRequest) ? lastRequest : null,
        retryAt, failures, needsNewRoute,
      };
    },
    restore(checkpoint: NavigationCheckpoint) {
      const { state: saved } = checkpoint;
      if (!saved.route || saved.status === 'idle' || saved.status === 'arrived') return;
      install(saved.route);
      session = checkpoint.session;
      revision = checkpoint.revision;
      progress = checkpoint.progress;
      confirmedStep = checkpoint.confirmedStep;
      viaPending = checkpoint.viaPending;
      latestTime = checkpoint.latestTime;
      sent = new Set(checkpoint.sent);
      lastRequest = checkpoint.lastRequest ?? -Infinity;
      retryAt = checkpoint.retryAt;
      failures = checkpoint.failures;
      needsNewRoute = checkpoint.needsNewRoute;
      lastEstimate = { remaining: saved.remaining, seconds: saved.seconds };
      publish({
        status: saved.status === 'rerouting' ? 'error' : saved.status,
        reliable: false, route: saved.route, remaining: saved.remaining,
        seconds: saved.status === 'paused' ? saved.seconds : undefined,
      });
    },
    start(route: RoutePreview) {
      pending?.abort();
      clearNotifications();
      session++;
      revision = 0;
      failures = 0;
      sent = new Set();
      install(route);
    },
    sample,
    loseSignal,
    pause() {
      if (!state.route || !['navigating', 'rerouting', 'error'].includes(state.status)) return;
      pending?.abort();
      for (const id of clearNotifications()) sent.delete(id);
      deliveryEpoch++;
      offRoute = 0;
      arrival = 0;
      confirmations = 0;
      needsNewRoute = state.status !== 'navigating';
      publish({ status: 'paused', route: state.route, reliable: false, ...lastEstimate });
    },
    resume() {
      if (state.status !== 'paused') return;
      resumedAt = now();
      publish({ route: state.route, reliable: false, status: needsNewRoute ? 'error' : 'navigating' });
    },
    end() {
      pending?.abort();
      clearNotifications();
      session++;
      publish({ status: 'idle', reliable: false });
    },
  };
}
