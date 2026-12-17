import type { LocationFix } from './location';
import { matchPosition, prepareGeometry } from './navigationGeometry';
import { previewRoute, type RoutePreview } from './routePlanning';
import { distanceBetween } from '../types/distance';
import { isCoordinate, type RouteStep, type RoutingProvider } from '../types/route';

export const maxFixAgeMs = 8_000;
export type NavigationStatus = 'idle' | 'navigating' | 'rerouting' | 'paused' | 'arrived' | 'error';
export type Guidance = { step: RouteStep; meters: number };
export type NavigationState = {
  status: NavigationStatus;
  route?: RoutePreview;
  reliable: boolean;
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
};

export function createNavigation({
  provider, update, notify, now = Date.now, cooldownMs = 15_000,
}: {
  provider: RoutingProvider;
  update: (state: NavigationState) => void;
  notify: (event: NavigationEvent, stillValid: () => boolean) => void;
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

  function publish(value: NavigationState) {
    state = value;
    update(value);
  }

  function install(route: RoutePreview) {
    geometry = prepareGeometry(route);
    progress = 0;
    latestTime = 0;
    lastAccepted = 0;
    offRoute = 0;
    arrival = 0;
    confirmedStep = 0;
    candidateStep = 0;
    confirmations = 0;
    revision++;
    publish({ status: 'navigating', reliable: false, route });
  }

  function emit(reason: NavigationEvent['reason'], suffix = reason as string, guidance?: Guidance, threshold?: number) {
    const id = `${session}:${revision}:${suffix}`;
    if (sent.has(id)) return false;
    sent.add(id);
    const currentSession = session;
    const currentRevision = revision;
    const issuedAt = deliveryEpoch;
    notify({ id, reason, guidance, threshold }, () => session === currentSession && revision === currentRevision &&
      deliveryEpoch === issuedAt &&
      (reason === 'arrival' ? state.status === 'arrived' :
        state.status === 'navigating' && (reason === 'reroute' ||
          (state.reliable && now() - lastAccepted <= maxFixAgeMs &&
            (reason !== 'turn' || state.next?.step.id === guidance?.step.id)))));
    return true;
  }

  async function reroute(fix: LocationFix, route: RoutePreview) {
    if (pending || now() < Math.max(lastRequest + cooldown, retryAt)) return;
    lastRequest = now();
    const request = new AbortController();
    pending = request;
    publish({ status: 'rerouting', route, reliable: false });
    try {
      const result = await provider.getRoute(fix.coordinate, route.target, request.signal);
      if (request.signal.aborted) return;
      const replacement = previewRoute(result, fix.coordinate, route.target);
      if (replacement.offsets.start > 150 || replacement.offsets.end > 150) throw new Error('Tuyến lệch điểm yêu cầu');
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
    if (timestamp <= latestTime) return;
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
        publish({ status, route, reliable: false });
      }
      if (!offRoute) offSince = timestamp;
      if (++offRoute >= 3 && timestamp - offSince >= 2_000) void reroute(fix, route);
      return;
    }
    offRoute = 0;
    // A nearby parallel road or an ambiguous position must not advance guidance.
    if (matched.distance > Math.max(10, Math.min(15, accuracy * 1.25))) {
      loseSignal();
      return;
    }
    lastAccepted = timestamp;
    progress = Math.max(progress, matched.along);
    const remaining = Math.max(0, geometry.length - progress);
    if (geometry.length - matched.along <= 25 && distanceBetween(fix.coordinate, route.target) <= Math.min(45, 25 + accuracy)) {
      if (++arrival >= 2) {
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
    const seconds = geometry.length ? route.durationSeconds * remaining / geometry.length : 0;
    publish({ status, route, reliable: true, remaining, seconds, eta: now() + seconds * 1000, next, speed, heading,
      current: geometry.maneuvers[confirmedStep]?.step });
    if (revision === 1 && emit('start')) return;
    if (!next || !next.meters || [4, 5, 6].includes(next.step.type)) return;
    const near = Math.max(50, Math.min(90, (speed ?? 0) * 4));
    const far = Math.max(200, Math.min(350, (speed ?? 0) * 12 + ([26, 27].includes(next.step.type) ? 35 : 0)));
    if (next.meters <= near) {
      sent.add(`${session}:${revision}:${next.step.id}:far`);
      emit('turn', `${next.step.id}:near`, next, near);
    } else if (next.meters <= far) emit('turn', `${next.step.id}:far`, next, far);
  }

  return {
    start(route: RoutePreview) {
      pending?.abort();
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
      deliveryEpoch++;
      offRoute = 0;
      arrival = 0;
      confirmations = 0;
      needsNewRoute = state.status !== 'navigating';
      publish({ status: 'paused', route: state.route, reliable: false });
    },
    resume() {
      if (state.status !== 'paused') return;
      publish({ ...state, status: needsNewRoute ? 'error' : 'navigating' });
    },
    end() {
      pending?.abort();
      session++;
      publish({ status: 'idle', reliable: false });
    },
  };
}
