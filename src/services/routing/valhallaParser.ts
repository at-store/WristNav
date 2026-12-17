import { isCoordinate, type Coordinate, type PlannedRoute, type RouteStep } from '../../types/route';

const invalidRoute = 'Valhalla trả về dữ liệu lộ trình không hợp lệ.';
const invalidShape = 'Hình học lộ trình từ Valhalla không hợp lệ.';
const precision = 1_000_000;

export function decodePolyline6(shape: string): Coordinate[] {
  const path: Coordinate[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  function readDelta() {
    let value = 0;
    for (let factor = 1; factor <= 32 ** 5 && index < shape.length; factor *= 32) {
      const code = shape.charCodeAt(index++) - 63;
      if (code < 0 || code > 63) break;
      value += (code % 32) * factor;
      if (code < 32) return value % 2 === 0 ? value / 2 : -(value + 1) / 2;
    }
    throw new Error(invalidShape);
  }

  while (index < shape.length) {
    latitude += readDelta();
    longitude += readDelta();
    const point = { latitude: latitude / precision, longitude: longitude / precision };
    if (!isCoordinate(point)) throw new Error(invalidShape);
    path.push(point);
  }

  if (path.length < 2) throw new Error(invalidShape);
  return path;
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(invalidRoute);
  return value as Record<string, unknown>;
}

function nonnegative(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(invalidRoute);
  return value;
}

function nonnegativeInteger(value: unknown) {
  const number = nonnegative(value);
  if (!Number.isSafeInteger(number)) throw new Error(invalidRoute);
  return number;
}

function toMeters(kilometers: unknown) {
  const meters = nonnegative(kilometers) * 1000;
  if (!Number.isFinite(meters)) throw new Error(invalidRoute);
  return meters;
}

function firstStreet(value: unknown) {
  return Array.isArray(value)
    ? value.find((name): name is string => typeof name === 'string' && Boolean(name.trim()))?.trim()
    : undefined;
}

export function parseValhallaRoute(data: unknown): PlannedRoute {
  const trip = asRecord(asRecord(data).trip);
  if (trip.status !== 0 || trip.units !== 'kilometers' || !Array.isArray(trip.legs) || !trip.legs.length) {
    throw new Error(invalidRoute);
  }

  const summary = asRecord(trip.summary);
  const distanceMeters = toMeters(summary.length);
  const durationSeconds = nonnegative(summary.time);
  const steps: RouteStep[] = [];

  const paths = trip.legs.map((value: unknown, legIndex: number) => {
    const leg = asRecord(value);
    if (typeof leg.shape !== 'string' || !Array.isArray(leg.maneuvers) || !leg.maneuvers.length) {
      throw new Error(invalidRoute);
    }
    const path = decodePolyline6(leg.shape);
    let previousDistance = 0;

    for (const [stepIndex, value] of leg.maneuvers.entries()) {
      const maneuver = asRecord(value);
      const start = nonnegativeInteger(maneuver.begin_shape_index);
      const end = nonnegativeInteger(maneuver.end_shape_index);
      if (start > end || end >= path.length || typeof maneuver.instruction !== 'string' ||
          !maneuver.instruction.trim()) {
        throw new Error(invalidRoute);
      }

      steps.push({
        id: `${legIndex}-${stepIndex}`,
        type: nonnegativeInteger(maneuver.type),
        instruction: maneuver.instruction.trim(),
        street: firstStreet(maneuver.begin_street_names) ?? firstStreet(maneuver.street_names),
        exitNumber: maneuver.roundabout_exit_count === undefined
          ? undefined : nonnegativeInteger(maneuver.roundabout_exit_count),
        distanceBeforeMeters: previousDistance,
        shape: { leg: legIndex, index: start },
      });
      // Valhalla's maneuver length is the distance from this maneuver to the next.
      previousDistance = toMeters(maneuver.length);
    }

    return path;
  });

  return { paths, steps, distanceMeters, durationSeconds };
}

export function parseValhallaRoutes(data: unknown, requestedAlternates: number): PlannedRoute[] {
  const primary = parseValhallaRoute(data);
  const { alternates } = asRecord(data);
  const routes = [primary];
  if (!Array.isArray(alternates) || requestedAlternates <= 0) return routes;
  for (const alternate of alternates.slice(0, requestedAlternates)) {
    try {
      routes.push(parseValhallaRoute(alternate));
    } catch {
      // A malformed alternate must not hide the usable main route.
    }
  }
  return routes;
}
