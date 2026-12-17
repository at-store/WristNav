import assert from 'node:assert/strict';
import test from 'node:test';

import { decodePolyline6, parseValhallaRoute, parseValhallaRoutes } from '../src/services/routing/valhallaParser';
import { stepNotification } from '../src/ui/routeInstructions';

const shape = 'ezlbg@_jrzhE_BbOdLbX';
const points = [
  { latitude: 21.027763, longitude: 105.83416 },
  { latitude: 21.027811, longitude: 105.833902 },
  { latitude: 21.0276, longitude: 105.8335 },
];

function routePayload() {
  return {
    trip: {
      status: 0,
      units: 'kilometers',
      summary: { length: 0.35, time: 28 },
      legs: [{
        shape,
        maneuvers: [
          { type: 1, instruction: 'Drive north.', length: 0.2, begin_shape_index: 0, end_shape_index: 1 },
          { type: 10, instruction: 'Turn right.', length: 0.15, begin_shape_index: 1, end_shape_index: 2,
            street_names: ['Đường Nguyễn Trãi ↱'], begin_street_names: [' ', 'Đường Nguyễn Trãi ↱'] },
          { type: 4, instruction: 'Arrive.', length: 0, begin_shape_index: 2, end_shape_index: 2 },
        ],
      }],
    },
  };
}

test('parses one, two or three Valhalla trips and ignores invalid or excess alternatives', () => {
  const main = routePayload();
  const alternate = (length: number) => ({
    trip: { ...routePayload().trip, summary: { length, time: 36 } },
  });
  assert.deepEqual(parseValhallaRoutes(main, 2).map((item) => item.distanceMeters), [350]);
  assert.deepEqual(parseValhallaRoutes({ ...main, alternates: [alternate(0.4)] }, 2)
    .map((item) => item.distanceMeters), [350, 400]);
  assert.deepEqual(parseValhallaRoutes({ ...main, alternates: [alternate(0.4), alternate(0.5), alternate(0.6)] }, 2)
    .map((item) => item.distanceMeters), [350, 400, 500]);
  assert.equal(parseValhallaRoutes({ ...main, alternates: [{ trip: {} }] }, 2).length, 1);
  assert.equal(parseValhallaRoutes({ ...main, alternates: [alternate(0.4)] }, 0).length, 1);
});

test('polyline6 decodes coordinates in latitude/longitude order with signed deltas', () => {
  assert.deepEqual(decodePolyline6(shape), points);
  assert.deepEqual(decodePolyline6('ACDE'), [
    { latitude: 0.000001, longitude: 0.000002 },
    { latitude: -0.000002, longitude: 0.000005 },
  ]);
});

test('polyline6 rejects truncated points, non-polyline characters, and out-of-range values', () => {
  for (const input of ['', '?', '??', '_', '??@', '!!??', '________?', '~~~~~^???']) {
    assert.throws(() => decodePolyline6(input), /Hình học/);
  }
});

test('parser preserves separate leg geometry and computes the approach distance for a turn', () => {
  const input = routePayload();
  input.trip.legs.push(structuredClone(input.trip.legs[0]));
  const route = parseValhallaRoute(input);
  assert.equal(route.distanceMeters, 350);
  assert.equal(route.durationSeconds, 28);
  assert.deepEqual(route.paths, [points, points]);
  assert.deepEqual(route.steps.map((step) => step.id), ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2']);
  assert.equal(route.steps[1].distanceBeforeMeters, 200);
  assert.equal(route.steps[3].distanceBeforeMeters, 0);
  assert.equal(stepNotification(route.steps[1], 1).body, 'RẼ PHẢI - 200 m\nĐường Nguyễn Trãi');
});

test('parser rejects empty trips, provider error payloads, and invalid distances or shape indices', () => {
  assert.throws(() => parseValhallaRoute(null), /lộ trình/);
  assert.throws(() => parseValhallaRoute({ error_code: 442, error: 'No path' }), /lộ trình/);
  const input = routePayload();
  for (const trip of [
    { ...input.trip, status: 1 },
    { ...input.trip, units: 'miles' },
    { ...input.trip, legs: [] },
    { ...input.trip, summary: { length: NaN, time: 28 } },
    { ...input.trip, summary: { length: 0.35, time: -1 } },
  ]) {
    assert.throws(() => parseValhallaRoute({ trip }), /lộ trình/);
  }

  const maneuver = input.trip.legs[0].maneuvers[0];
  maneuver.end_shape_index = points.length;
  assert.throws(() => parseValhallaRoute(input), /lộ trình/);
  maneuver.end_shape_index = 1;
  maneuver.length = -1;
  assert.throws(() => parseValhallaRoute(input), /lộ trình/);
  maneuver.length = 0.2;
  input.trip.legs[0].maneuvers = [];
  assert.throws(() => parseValhallaRoute(input), /lộ trình/);
});
