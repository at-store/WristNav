import type { NavigationEvent, NotificationMode, TurnReading } from './navigation';

type Notice = {
  event: NavigationEvent;
  valid: () => boolean;
  read: () => TurnReading | undefined;
};

export type Delivery = { event: NavigationEvent; turn?: TurnReading };
export type DeliveryCheckpoint = { lastSent: number | null; covered?: { key: string; until: number } };

export const notificationModes = [
  { value: 'minimal', label: 'Ít' },
  { value: 'standard', label: 'Tiêu chuẩn' },
  { value: 'detailed', label: 'Chi tiết' },
] as const;

export function createNavigationNotifications(
  send: (read: () => Delivery | undefined) => Promise<boolean>,
  now = Date.now,
) {
  let mode: NotificationMode = 'standard';
  let turn: Notice | undefined;
  let info: Notice | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending = false;
  let inFlight: Promise<void> | undefined;
  let epoch = 0;
  let lastSent = -Infinity;
  let covered: { key: string; until: number } | undefined;

  function clear() {
    const discardedTurn = turn?.event.id;
    epoch++;
    turn = undefined;
    info = undefined;
    covered = undefined;
    clearTimeout(timer);
    return discardedTurn ? [discardedTurn] : [];
  }

  function read(notice: Notice) {
    if (!notice.valid()) return;
    if (notice.event.reason !== 'turn') return { event: notice.event };
    const turn = notice.read();
    if (!turn || turn.guidance.step.id !== notice.event.guidance?.step.id || turn.guidance.meters <= 0) return;
    const key = `${notice.event.routeId}:${turn.guidance.step.id}`;
    if (covered?.key === key && covered.until > now()) return;
    return { event: notice.event, turn };
  }

  function pump() {
    clearTimeout(timer);
    if (sending) return;
    if (turn && !read(turn)) turn = undefined;
    if (info && !read(info)) info = undefined;
    const notice = turn ?? info;
    if (!notice) return;
    const reading = notice.read();
    const secondsToTurn = reading ? reading.guidance.meters / Math.max(1, reading.speed ?? 0) : Infinity;
    const gap = Math.min(mode === 'minimal' ? 8_000 : 6_000, Math.max(2_500, (secondsToTurn - 2) * 1_000));
    const delay = lastSent + gap - now();
    if (delay > 0) {
      timer = setTimeout(pump, delay);
      return;
    }
    if (notice === turn) turn = undefined;
    else info = undefined;
    const generation = epoch;
    const fresh = () => {
      if (generation !== epoch || (notice.event.reason !== 'turn' && turn && read(turn))) return;
      const delivery = read(notice);
      if (!delivery?.turn) return delivery;
      const { following, speed } = delivery.turn;
      if (!following || following.meters <= 0 || following.meters > Math.min(110, Math.max(60, (speed ?? 0) * 6))) {
        return { ...delivery, turn: { ...delivery.turn, following: undefined } };
      }
      return delivery;
    };
    sending = true;
    // Capture the payload used just before iOS scheduling, not when enqueued.
    let delivered: Delivery | undefined;
    inFlight = send(() => { delivered = fresh(); return delivered; }).then((accepted) => {
      if (!accepted) return;
      lastSent = now();
      if (generation === epoch && delivered?.turn?.following) {
        const { guidance, following, speed } = delivered.turn;
        covered = {
          key: `${delivered.event.routeId}:${following.step.id}`,
          until: now() + Math.max(6_000, Math.min(20_000, (guidance.meters + following.meters) / Math.max(3, speed ?? 0) * 1000)),
        };
      }
    }).catch(() => {}).finally(() => {
      sending = false;
      inFlight = undefined;
      pump();
    });
  }

  return {
    clear,
    flush: () => inFlight,
    checkpoint: (): DeliveryCheckpoint => ({ lastSent: Number.isFinite(lastSent) ? lastSent : null, covered }),
    restore(checkpoint: DeliveryCheckpoint) {
      lastSent = checkpoint.lastSent ?? -Infinity;
      covered = checkpoint.covered;
    },
    mode: () => mode,
    setMode(value: NotificationMode) {
      mode = value;
      if (turn && (mode === 'minimal' ? turn.event.stage !== 'near' : mode === 'standard' && turn.event.stage === 'early')) {
        turn = undefined;
      }
      pump();
    },
    enqueue(event: NavigationEvent, valid: Notice['valid'], readTurn: Notice['read']) {
      const notice = { event, valid, read: readTurn };
      if (event.reason === 'turn') {
        if (mode === 'minimal' && event.stage !== 'near') return;
        if (mode === 'standard' && event.stage === 'early') return;
        turn = notice;
      } else info = notice;
      pump();
    },
  };
}
