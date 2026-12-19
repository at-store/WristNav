import type { RoutePreview } from '../../services/routePlanning';
import { prepareGeometry, splitRouteProgress } from '../../services/navigationGeometry';
import type { Coordinate } from '../../types/route';

type Point = { x: number; y: number };
type Segment = { from: Point; to: Point };
type Interval = [number, number];
type Overlay = { key: string; coordinates: Coordinate[]; routeIndex: number; role: 'alternate' | 'outline' | 'selected' | 'traveled' };

const sharedTolerance = 2;
const cellSize = 160;
const minDirectionMatch = Math.cos(8 * Math.PI / 180);
const metersPerDegree = 111_195;

function interpolate(from: Coordinate, to: Coordinate, fraction: number): Coordinate {
  if (fraction <= 0) return from;
  if (fraction >= 1) return to;
  return {
    latitude: from.latitude + (to.latitude - from.latitude) * fraction,
    longitude: from.longitude + (to.longitude - from.longitude) * fraction,
  };
}

function segmentCells({ from, to }: Segment) {
  const cells = new Set<string>();
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) / cellSize));
  for (let i = 0; i < steps; i++) {
    const x0 = from.x + (to.x - from.x) * i / steps;
    const x1 = from.x + (to.x - from.x) * (i + 1) / steps;
    const y0 = from.y + (to.y - from.y) * i / steps;
    const y1 = from.y + (to.y - from.y) * (i + 1) / steps;
    for (let x = Math.floor((Math.min(x0, x1) - sharedTolerance) / cellSize);
      x <= Math.floor((Math.max(x0, x1) + sharedTolerance) / cellSize); x++) {
      for (let y = Math.floor((Math.min(y0, y1) - sharedTolerance) / cellSize);
        y <= Math.floor((Math.max(y0, y1) + sharedTolerance) / cellSize); y++) cells.add(`${x},${y}`);
    }
  }
  return cells;
}

function sharedInterval({ from, to }: Segment, selected: Segment): Interval | undefined {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  const sx = selected.to.x - selected.from.x;
  const sy = selected.to.y - selected.from.y;
  const selectedLength = Math.hypot(sx, sy);
  const along = sx * ux + sy * uy;
  if (!length || !selectedLength || Math.abs(along) < selectedLength * minDirectionMatch) return;

  const originX = selected.from.x - from.x;
  const originY = selected.from.y - from.y;
  const offset = originX * ux + originY * uy;
  const lateral = originY * ux - originX * uy;
  const drift = sy * ux - sx * uy;
  let first = 0;
  let last = 1;
  if (Math.abs(drift) < 1e-6) {
    if (Math.abs(lateral) > sharedTolerance) return;
  } else {
    const a = (-sharedTolerance - lateral) / drift;
    const b = (sharedTolerance - lateral) / drift;
    first = Math.max(0, Math.min(a, b));
    last = Math.min(1, Math.max(a, b));
    if (last <= first) return;
  }
  const start = Math.max(0, (offset + Math.min(first * along, last * along)) / length);
  const end = Math.min(1, (offset + Math.max(first * along, last * along)) / length);
  if (end > start) return [start, end];
}

function alternatePaths(selected: RoutePreview) {
  const longitudeScale = metersPerDegree * Math.cos(selected.origin.latitude * Math.PI / 180);
  const project = ({ latitude, longitude }: Coordinate) => ({
    x: (longitude - selected.origin.longitude) * longitudeScale,
    y: (latitude - selected.origin.latitude) * metersPerDegree,
  });
  const grid = new Map<string, Segment[]>();
  for (const path of selected.paths) {
    const points = path.map(project);
    points.slice(1).forEach((to, i) => {
      const segment = { from: points[i], to };
      for (const cell of segmentCells(segment)) {
        const bucket = grid.get(cell);
        if (bucket) bucket.push(segment);
        else grid.set(cell, [segment]);
      }
    });
  }

  return (path: Coordinate[]) => {
    const pieces: Coordinate[][] = [];
    let piece: Coordinate[] = [];
    const points = path.map(project);
    const finish = () => {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
    };
    function append(from: Coordinate, to: Coordinate, start: number, end: number) {
      if (piece.length === 0) piece.push(interpolate(from, to, start));
      piece.push(interpolate(from, to, end));
    }
    points.slice(1).forEach((to, i) => {
      const segment = { from: points[i], to };
      if (segment.from.x === to.x && segment.from.y === to.y) return;
      const candidates = new Set<Segment>();
      for (const cell of segmentCells(segment)) for (const item of grid.get(cell) ?? []) candidates.add(item);
      const clips = [...candidates].flatMap((item) => {
        const interval = sharedInterval(segment, item);
        return interval ? [interval] : [];
      }).sort(([a], [b]) => a - b);
      let cursor = 0;
      for (const [start, end] of clips) {
        if (start > cursor + 1e-7) append(path[i], path[i + 1], cursor, start);
        finish();
        cursor = Math.max(cursor, end);
      }
      if (cursor < 1 - 1e-7) append(path[i], path[i + 1], cursor, 1);
    });
    finish();
    return pieces;
  };
}

function geometryId(route: RoutePreview) {
  let hash = 2166136261;
  for (const path of route.paths) {
    hash = Math.imul(hash ^ path.length, 16777619);
    for (const point of path) {
      hash = Math.imul(hash ^ Math.round(point.latitude * 1e6), 16777619);
      hash = Math.imul(hash ^ Math.round(point.longitude * 1e6), 16777619);
    }
  }
  return (hash >>> 0).toString(36);
}

export function routeOverlays(selected: RoutePreview | undefined, candidates: RoutePreview[] | undefined, live: boolean): Overlay[] {
  if (!selected) return [];
  const selectedIndex = live ? -1 : (candidates?.indexOf(selected) ?? -1);
  const selectedId = `${selectedIndex}:${geometryId(selected)}`;
  const overlays: Overlay[] = [];
  if (!live && candidates?.some((route) => route !== selected)) {
    // Clip only the gray strokes and their hit areas. Planning and navigation retain the original paths.
    const clip = alternatePaths(selected);
    candidates.forEach((route, routeIndex) => {
      if (route === selected) return;
      const id = `${routeIndex}:${geometryId(route)}`;
      route.paths.forEach((path, leg) => clip(path).forEach((coordinates, piece) => {
        overlays.push({ key: `${selectedId}/${id}/${leg}/alternate/${piece}`, coordinates, routeIndex, role: 'alternate' });
      }));
    });
  }
  for (const role of ['outline', 'selected'] as const) {
    selected.paths.forEach((coordinates, leg) => {
      if (coordinates.length > 1) overlays.push({
        key: `${selectedId}/${leg}/${role}`, coordinates, routeIndex: selectedIndex, role,
      });
    });
  }
  return overlays;
}

export function liveRouteOverlays(route: RoutePreview) {
  const geometry = prepareGeometry(route);
  const id = geometryId(route);
  const line = (coordinates: Coordinate[], leg: number, role: Overlay['role']): Overlay =>
    ({ key: `live/${id}/${leg}/${role}`, coordinates, routeIndex: -1, role });
  // MapKit re-adds overlays on coordinate updates. Keep the gray underlay static so
  // the changing green remainder stays above it, including at self-intersections.
  const underlay = (['outline', 'traveled'] as const).flatMap((role) =>
    route.paths.flatMap((path, leg) => path.length > 1 ? [line(path, leg, role)] : []));
  return (distance: number): Overlay[] => [
    ...underlay,
    ...splitRouteProgress(route.paths, geometry, distance).flatMap(({ remaining }, leg) =>
      remaining && remaining.length > 1 ? [line(remaining, leg, 'selected')] : []),
  ];
}
