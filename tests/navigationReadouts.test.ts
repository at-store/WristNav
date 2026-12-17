import assert from 'node:assert/strict';
import test from 'node:test';

import type { LocationFix } from '../src/services/location';
import type { NavigationState } from '../src/services/navigation';
import { freshMapFix, movementBearing, navigationReadouts } from '../src/ui/map/navigationReadouts';
import { compactHandleHeight, liveSheetHeights } from '../src/ui/map/sheetLayout';

const now = 20_000;
const fix: LocationFix = {
  coordinate: { latitude: 0, longitude: 0 }, accuracy: 5, timestamp: now, speed: 10, heading: 0,
};

test('marker bearing requires a fresh, accurate fix with GPS movement and a valid course', () => {
  assert.equal(movementBearing(fix, now), 0);
  assert.equal(movementBearing({ ...fix, heading: 359 }, now), 359);
  for (const patch of [{ speed: 0 }, { speed: null }, { accuracy: 85 }, { timestamp: 12_000 },
    { heading: 360 }, { heading: -1 }, { heading: null }, { heading: NaN }]) {
    assert.equal(movementBearing({ ...fix, ...patch }, now), undefined);
  }
  assert.equal(freshMapFix(undefined, now), false);
  assert.equal(freshMapFix({ ...fix, timestamp: 23_000 }, now), false);
});

test('reads speed and ETA only from a current reliable session, preserving zero and paused estimates', () => {
  const state: NavigationState = { status: 'navigating', reliable: true, remaining: 1800, seconds: 66, eta: 86_000, speed: 0 };
  assert.deepEqual(navigationReadouts(state, fix, now), {
    paused: false, remaining: '1,8 km', duration: '2 phút', eta: 86_000, speed: 0,
  });
  for (const kmh of [12, 36, 60]) {
    assert.equal(navigationReadouts({ ...state, speed: kmh / 3.6 }, fix, now).speed, kmh);
  }
  for (const invalid of [-1, Infinity, NaN, undefined]) {
    assert.equal(navigationReadouts({ ...state, speed: invalid }, fix, now).speed, undefined);
  }
  assert.equal(navigationReadouts(state, fix, now + 8000).speed, undefined);
  assert.deepEqual(navigationReadouts({ ...state, status: 'paused', reliable: false }, fix, now), {
    paused: true, remaining: '1,8 km', duration: '2 phút', eta: undefined, speed: undefined,
  });
  assert.deepEqual(navigationReadouts({ status: 'navigating', reliable: false }, fix, now), {
    paused: false, remaining: undefined, duration: undefined, eta: undefined, speed: undefined,
  });
});

test('live sheet leaves room for the map and only expands by the measured height of its details', () => {
  const fixed = 144;
  const base = fixed + compactHandleHeight + 2;
  assert.deepEqual(liveSheetHeights(700, fixed, 40, 155), [base, base + 20, base + 40]);
  assert.deepEqual(liveSheetHeights(700, fixed, 0, 155), [base, base, base]);
  assert.deepEqual(liveSheetHeights(base + 237, fixed, 80, 150), [base, base + 3, base + 5]);
});
