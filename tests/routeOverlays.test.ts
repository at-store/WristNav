import assert from 'node:assert/strict';
import test from 'node:test';

import { createRoutePlanner, previewRoute, type PlanState, type RoutePreview } from '../src/services/routePlanning';
import type { Coordinate, PlannedRoute } from '../src/types/route';
import { routeOverlays } from '../src/ui/map/routeOverlays';

const point = (x: number, y = 0): Coordinate => ({ latitude: y / 111_195, longitude: x / 111_195 });
const origin = point(0);
const target = point(600);
const planned = (...paths: Coordinate[][]): PlannedRoute => ({ paths, steps: [], distanceMeters: 600, durationSeconds: 60 });
const preview = (...paths: Coordinate[][]) => previewRoute(planned(...paths), origin, target);
const gray = (selected: RoutePreview, ...routes: RoutePreview[]) =>
  routeOverlays(selected, [selected, ...routes], false).filter(({ role }) => role === 'alternate');

test('clips shared start/end on two or three routes while leaving the complete green path', () => {
  const selected = preview([origin, point(300), target]);
  const left = preview([origin, point(150), point(300, 75), point(450), target]);
  const right = preview([origin, point(100), point(300, -95), point(520), target]);
  const before = JSON.stringify([selected, left, right]);
  for (const alternatives of [[left], [left, right]]) {
    const overlays = routeOverlays(selected, [selected, ...alternatives], false);
    assert.deepEqual(overlays.map(({ role }) => role), [...alternatives.map(() => 'alternate'), 'outline', 'selected']);
    assert.equal(overlays.at(-1)?.coordinates, selected.paths[0]);
    for (const [index, route] of alternatives.entries()) {
      assert.equal(overlays[index].routeIndex, index + 1);
      assert.deepEqual(overlays[index].coordinates, route.paths[0].slice(1, -1));
    }
    assert.equal(new Set(overlays.map(({ key }) => key)).size, overlays.length);
  }
  assert.equal(JSON.stringify([selected, left, right]), before);
});

test('handles shared paths with different vertex spacing, reversed direction and separate legs', () => {
  const selected = preview([origin, point(260)], [point(260), target]);
  assert.equal(gray(selected, preview([target, point(380), point(50), origin])).length, 0);

  const first = point(-100);
  const last = point(700);
  const partiallyShared = preview([first, last]);
  assert.deepEqual(gray(selected, partiallyShared).map(({ coordinates }) => coordinates.map(({ longitude }) => Math.round(longitude * 111_195))),
    [[-100, 0], [600, 700]]);
});

test('keeps crossings and distinct parallel streets tappable', () => {
  const selected = preview([origin, target]);
  const crossing = preview([point(300, -80), point(300, 80)]);
  const parallel = preview([point(0, 5), point(600, 5)]);
  assert.deepEqual(gray(selected, crossing, parallel).map(({ coordinates }) => coordinates),
    [crossing.paths[0], parallel.paths[0]]);
});

test('map indices match repeated planner selections and live reroutes show only the current geometry', async () => {
  const paths = [
    [origin, target],
    [origin, point(320, 60), target],
    [origin, point(320, -60), target],
  ];
  let state: PlanState = { status: 'idle' };
  const planner = createRoutePlanner({
    getRoute: async () => planned(paths[0]),
    getRoutes: async () => paths.map((path) => planned(path)),
  }, (value) => { state = value; });
  planner.chooseDestination({ id: 'dest', source: 'pin', label: 'Đích', address: '', coordinate: target });
  await planner.calculate(origin, async () => true);
  const selectionKeys = new Map<number, string[]>();
  for (const index of [0, 2, 1, 0, 2]) {
    const overlays = routeOverlays(state.route, state.routes, false);
    const tap = overlays.find((overlay) => overlay.routeIndex === index && overlay.role !== 'outline');
    assert.ok(tap);
    planner.selectRoute(tap.routeIndex);
    assert.equal(state.route, state.routes?.[index]);
    const next = routeOverlays(state.route, state.routes, false);
    assert.equal(next.at(-1)?.coordinates, paths[index]);
    const keys = next.map(({ key }) => key);
    if (selectionKeys.has(index)) assert.deepEqual(keys, selectionKeys.get(index));
    selectionKeys.set(index, keys);
  }
  const live = routeOverlays(state.route, state.routes, true);
  const replacement = preview([point(40), point(320, 70), target]);
  const reroute = routeOverlays(replacement, state.routes, true);
  assert.deepEqual(live.map(({ role }) => role), ['outline', 'selected']);
  assert.deepEqual(reroute.map(({ role }) => role), ['outline', 'selected']);
  assert.equal(reroute[1].coordinates, replacement.paths[0]);
  assert.notEqual(reroute[1].key, live[1].key);
});
