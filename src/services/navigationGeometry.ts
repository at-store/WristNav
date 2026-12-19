import { distanceBetween } from '../types/distance';
import type { Coordinate, PlannedRoute } from '../types/route';

const radians = Math.PI / 180;
const metersPerDegree = 111_195;

export function prepareGeometry(route: PlannedRoute) {
  let length = 0;
  const segments = route.paths.flatMap((path, leg) => path.slice(1).flatMap((end, index) => {
    const start = path[index];
    const distance = distanceBetween(start, end);
    const segment = { start, end, offset: length, length: distance, leg, index };
    length += distance;
    return distance > 0 ? [segment] : [];
  }));
  let legOffset = 0;
  const offsets = route.paths.map((path) => {
    const offsets = path.map((point, index) => {
      if (index) legOffset += distanceBetween(path[index - 1], point);
      return legOffset;
    });
    return offsets;
  });
  let fallback = 0;
  const maneuvers = route.steps.map((step) => {
    fallback += step.distanceBeforeMeters;
    return { step, offset: step.shape ? offsets[step.shape.leg]?.[step.shape.index] ?? fallback : fallback };
  });
  return { segments, length, maneuvers };
}

export type Geometry = ReturnType<typeof prepareGeometry>;

export function matchPosition(geometry: Geometry, coordinate: Coordinate, progress: number, window: number, heading?: number) {
  let best: { along: number; distance: number; score: number } | undefined;
  const scale = Math.cos(coordinate.latitude * radians) * metersPerDegree;
  for (const segment of geometry.segments) {
    if (segment.offset > progress + window || segment.offset + segment.length < progress - 55) continue;
    const x = (segment.start.longitude - coordinate.longitude) * scale;
    const y = (segment.start.latitude - coordinate.latitude) * metersPerDegree;
    const dx = (segment.end.longitude - segment.start.longitude) * scale;
    const dy = (segment.end.latitude - segment.start.latitude) * metersPerDegree;
    const square = dx * dx + dy * dy;
    if (!square) continue;
    const fraction = Math.max(0, Math.min(1, -(x * dx + y * dy) / square));
    const along = segment.offset + fraction * segment.length;
    if (along > progress + window || along < progress - 55) continue;
    const distance = Math.hypot(x + fraction * dx, y + fraction * dy);
    const bearing = Math.atan2(dx, dy) / radians;
    const headingPenalty = heading === undefined ? 0 : 20 * (1 - Math.cos((bearing - heading) * radians));
    const score = distance + headingPenalty + Math.abs(along - progress) * 0.08;
    if (!best || score < best.score) best = { along, distance, score };
  }
  return best;
}

function segmentAt(geometry: Geometry, distance: number) {
  const { segments } = geometry;
  let low = 0;
  let high = segments.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (distance <= segments[mid].offset + segments[mid].length) high = mid;
    else low = mid + 1;
  }
  return segments[low];
}

function pointOnSegment(segment: Geometry['segments'][number], distance: number): Coordinate {
  if (distance <= segment.offset) return segment.start;
  if (distance >= segment.offset + segment.length) return segment.end;
  const fraction = (distance - segment.offset) / segment.length;
  return {
    latitude: segment.start.latitude + fraction * (segment.end.latitude - segment.start.latitude),
    longitude: segment.start.longitude + fraction * (segment.end.longitude - segment.start.longitude),
  };
}

export function coordinateAt(geometry: Geometry, distance: number): Coordinate | undefined {
  const segment = segmentAt(geometry, distance);
  if (!segment) return undefined;
  return pointOnSegment(segment, distance);
}

export function splitRouteProgress(paths: Coordinate[][], geometry: Geometry, distance: number) {
  const segment = segmentAt(geometry, distance);
  return paths.map((path, leg) => {
    if (!segment || !Number.isFinite(distance) || distance <= 0) return { remaining: path };
    if (distance >= geometry.length || leg < segment.leg) return { traveled: path };
    if (leg > segment.leg) return { remaining: path };
    const { index, start, end } = segment;
    const point = pointOnSegment(segment, distance);
    return {
      traveled: point === start ? path.slice(0, index + 1) : [...path.slice(0, index + 1), point],
      remaining: point === end ? path.slice(index + 1) : [point, ...path.slice(index + 1)],
    };
  });
}
