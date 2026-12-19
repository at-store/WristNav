import assert from 'node:assert/strict';
import test from 'node:test';

import { coordinateAt, matchPosition, prepareGeometry, splitRouteProgress } from '../src/services/navigationGeometry';
import { previewRoute } from '../src/services/routePlanning';
import { liveRouteOverlays } from '../src/ui/map/routeOverlays';
import type { Coordinate, PlannedRoute } from '../src/types/route';

const point = (east: number, north: number): Coordinate => ({ latitude: north / 111_195, longitude: east / 111_195 });
const path = [point(0, 0), point(60, 40), point(90, 80)];
const end = point(140, 80);
const planned: PlannedRoute = { paths: [path, [path[2], end]], steps: [], distanceMeters: 170, durationSeconds: 30 };

test('route split preserves legs, exact vertices and interpolates both coordinates', () => {
  const geometry = prepareGeometry(planned);
  const split = (meters: number) => splitRouteProgress(planned.paths, geometry, meters);
  const first = geometry.segments[0];
  assert.deepEqual(split(0), planned.paths.map((remaining) => ({ remaining })));
  assert.deepEqual(split(geometry.length), planned.paths.map((traveled) => ({ traveled })));
  const half = split(first.length / 2);
  const fromGreen = half[0].remaining?.[0];
  assert.deepEqual(fromGreen, point(30, 20));
  assert.deepEqual(half[0].traveled?.at(-1), fromGreen);
  assert.equal(half[1].remaining, planned.paths[1]);
  assert.deepEqual(split(first.length)[0], { traveled: path.slice(0, 2), remaining: path.slice(1) });
  assert.deepEqual(split(geometry.segments[2].offset)[1], { remaining: planned.paths[1] });
});

test('a self-intersection splits by matched along-route distance rather than the crossing coordinate', () => {
  const crossing = point(120, 120);
  const paths = [[point(0, 0), crossing, point(240, 240), point(240, 0), crossing, point(0, 240)]];
  const geometry = prepareGeometry({ ...planned, paths });
  const first = matchPosition(geometry, crossing, geometry.segments[0].length - 25, 100, 45);
  const later = matchPosition(geometry, crossing, geometry.segments[4].offset - 25, 100, 315);
  assert.ok(first && later && later.along > first.along + 100);
  assert.deepEqual(coordinateAt(geometry, first.along), coordinateAt(geometry, later.along));
  assert.equal(splitRouteProgress(paths, geometry, first.along)[0].traveled?.length, 2);
  assert.equal(splitRouteProgress(paths, geometry, later.along)[0].traveled?.length, 5);
});

test('live MapKit layers keep the gray underlay stable and update only the green geometry', () => {
  const layers = liveRouteOverlays(previewRoute(planned, path[0], end));
  const geometry = prepareGeometry(planned);
  const start = layers(0);
  const part = layers(geometry.segments[0].length / 2);
  assert.deepEqual(part.map(({ key }) => key), start.map(({ key }) => key));
  assert.equal(part[2], start[2]);
  assert.notDeepEqual(part[4].coordinates, start[4].coordinates);
  assert.equal(part[5].coordinates, start[5].coordinates);
  assert.deepEqual(layers(geometry.length).map(({ role }) => role), ['outline', 'outline', 'traveled', 'traveled']);
});
