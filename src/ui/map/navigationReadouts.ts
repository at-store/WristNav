import type { LocationFix } from '../../services/location';
import { maxFixAgeMs, type NavigationState } from '../../services/navigation';
import { formatDistance, formatDuration } from '../routeInstructions';

function nonnegative(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function freshMapFix(fix: LocationFix | undefined, now: number): fix is LocationFix {
  return Boolean(fix && Number.isFinite(fix.timestamp) && fix.timestamp <= now + 2_000 &&
    now - fix.timestamp < maxFixAgeMs && nonnegative(fix.accuracy) && fix.accuracy <= 45);
}

export function movementBearing(fix: LocationFix | undefined, now: number) {
  if (!freshMapFix(fix, now) || !nonnegative(fix.speed) || fix.speed < 1.5 ||
      !nonnegative(fix.heading) || fix.heading >= 360) return undefined;
  return fix.heading;
}

export function navigationReadouts(state: NavigationState, fix: LocationFix | undefined, now: number) {
  const paused = state.status === 'paused';
  const showEstimate = paused || state.reliable;
  const remaining = showEstimate && nonnegative(state.remaining) ? formatDistance(state.remaining) : undefined;
  const duration = showEstimate && nonnegative(state.seconds)
    ? state.seconds === 0 ? '0 phút' : formatDuration(state.seconds) : undefined;
  const eta = !paused && state.reliable && nonnegative(state.eta) && state.eta >= now && state.eta <= 8.64e15
    ? state.eta : undefined;
  const speed = !paused && state.reliable && state.status !== 'arrived' && freshMapFix(fix, now) && nonnegative(state.speed)
    ? Math.round(state.speed * 3.6) : undefined;
  return { paused, remaining, duration, eta, speed };
}
