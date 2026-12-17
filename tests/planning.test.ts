import assert from 'node:assert/strict';
import test from 'node:test';

import { createRoutePlanner, previewRoute, type PlanState } from '../src/services/routePlanning';
import type { Destination, PlannedRoute } from '../src/types/route';
import { automaticFrame, detailRegion, framePoints } from '../src/ui/map/camera';

const origin = { latitude: 10, longitude: 106 };
const destination: Destination = {
  id: 'fixture', coordinate: { latitude: 11, longitude: 106 }, label: 'Điểm thử', address: 'Việt Nam',
  countryCode: 'vn', source: 'geoapify',
};
const route: PlannedRoute = { paths: [[origin, destination.coordinate]], steps: [], distanceMeters: 100, durationSeconds: 10 };

test('far destination needs confirmation, replacing or clearing destination removes route and marker state', async () => {
  const states: PlanState[] = [];
  let requests = 0;
  const planner = createRoutePlanner({ getRoute: async () => { requests++; return route; } }, (state) => states.push(state));
  planner.chooseDestination(destination);
  await planner.calculate(origin, async () => false);
  assert.equal(requests, 0);
  await planner.calculate(origin, async () => true);
  assert.equal(requests, 1);
  assert.equal(states.at(-1)?.status, 'ready');
  planner.chooseDestination({ ...destination, id: 'replacement' });
  assert.equal(states.at(-1)?.route, undefined);
  assert.equal(states.at(-1)?.destination?.id, 'replacement');
  planner.chooseDestination();
  assert.equal(states.at(-1)?.destination, undefined);
  assert.equal(states.at(-1)?.route, undefined);
});

test('cancelling a pending route prevents a stale result restoring the previous destination', async () => {
  let finish!: (value: PlannedRoute) => void;
  const states: PlanState[] = [];
  const planner = createRoutePlanner({ getRoute: () => new Promise((resolve) => { finish = resolve; }) },
    (state) => states.push(state));
  planner.chooseDestination(destination);
  const pending = planner.calculate(destination.coordinate, async () => true);
  planner.chooseDestination();
  finish(route);
  await pending;
  assert.equal(states.at(-1)?.destination, undefined);
  assert.equal(states.at(-1)?.route, undefined);
});

test('camera includes requested endpoints, detects offsets and avoids reframing on GPS updates', () => {
  const preview = previewRoute(route, origin, destination.coordinate);
  assert.equal(preview.offsets.start, 0);
  assert.equal(preview.offsets.end, 0);
  const mismatched = previewRoute(route, { latitude: 9, longitude: 106 }, destination.coordinate);
  assert.ok(mismatched.offsets.start > 50_000);
  assert.deepEqual(framePoints(preview).at(-1), destination.coordinate);
  assert.equal(automaticFrame({ framed: false }, destination), 'destination');
  assert.equal(automaticFrame({ framed: true, destination, route: preview }, destination, preview, origin), undefined);
  assert.equal(automaticFrame({ framed: true, destination }, destination, preview), 'route');
  assert.ok(detailRegion(origin, 400, 65).latitude > origin.latitude);
});
