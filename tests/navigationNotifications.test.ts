import assert from 'node:assert/strict';
import test from 'node:test';

import type { NavigationEvent, TurnReading } from '../src/services/navigation';
import { createNavigationNotifications } from '../src/services/navigationNotifications';
import { createGpsSimulator, defaultSimulation } from '../src/services/gpsSimulator';
import type { RouteStep } from '../src/types/route';

const step = (id: string, type: number): RouteStep => ({
  id, type, instruction: id, distanceBeforeMeters: 0,
});
const right = step('right', 10);
const left = step('left', 15);
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

function turn(routeId: string, id: string, reading: TurnReading, stage: NavigationEvent['stage'] = 'near'): NavigationEvent {
  return { routeId, id, reason: 'turn', guidance: reading.guidance, stage };
}

test('coalesces a burst, refreshes distance, and combines actual spacing between nearby turns', async (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000 });
  const sent: { event: NavigationEvent; turn?: TurnReading }[] = [];
  const queue = createNavigationNotifications(async (read) => {
    const notice = read();
    if (notice) sent.push(notice);
    return Boolean(notice);
  });
  queue.enqueue({ routeId: 'a', id: 'start', reason: 'start' }, () => true, () => undefined);
  await flush();
  const reading: TurnReading = {
    speed: 8, guidance: { step: right, meters: 150 }, following: { step: left, meters: 50 },
  };
  queue.enqueue(turn('a', 'right-early', reading, 'far'), () => true, () => reading);
  context.mock.timers.tick(3_000);
  reading.guidance.meters = 100;
  queue.enqueue(turn('a', 'right-latest', reading), () => true, () => reading);
  context.mock.timers.tick(2_999);
  assert.deepEqual(sent.map(({ event }) => event.id), ['start']);
  context.mock.timers.tick(1);
  await flush();
  assert.deepEqual(sent.map(({ event }) => event.id), ['start', 'right-latest']);
  assert.equal(sent[1].turn?.guidance.meters, 100);
  assert.equal(sent[1].turn?.following?.meters, 50);
  const next = { speed: 8, guidance: { step: left, meters: 40 } };
  queue.enqueue(turn('a', 'left-near', next), () => true, () => next);
  context.mock.timers.tick(8_000);
  await flush();
  assert.equal(sent.length, 2);
});

test('serializes sends, invalidates a route pending permission, and discards stale maneuvers', async (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000 });
  let release!: () => void;
  let concurrent = 0;
  let maxConcurrent = 0;
  const sent: string[] = [];
  const queue = createNavigationNotifications(async (read) => {
    concurrent++;
    maxConcurrent = Math.max(maxConcurrent, concurrent);
    await new Promise<void>((resolve) => { release = resolve; });
    const notice = read();
    if (notice) sent.push(notice.event.id);
    concurrent--;
    return Boolean(notice);
  });
  const reading = { speed: 12, guidance: { step: right, meters: 40 } };
  queue.enqueue(turn('old', 'old-turn', reading), () => true, () => reading);
  queue.clear();
  queue.enqueue({ id: 'reroute', routeId: 'new', reason: 'reroute' }, () => true, () => undefined);
  release();
  await flush();
  release();
  await flush();
  assert.deepEqual(sent, ['reroute']);
  assert.equal(maxConcurrent, 1);
  let valid = true;
  queue.enqueue(turn('new', 'passed', reading), () => valid, () => reading);
  valid = false;
  context.mock.timers.tick(6_000);
  await flush();
  assert.deepEqual(sent, ['reroute']);
});

test('uses live simulated speed for urgency and respects notification mode', async (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000 });
  const sent: string[] = [];
  const queue = createNavigationNotifications(async (read) => {
    const notice = read();
    if (notice) sent.push(notice.event.id);
    return Boolean(notice);
  });
  const speed = (kmh: number) => createGpsSimulator({
    paths: [[{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0.01 }]],
    steps: [], distanceMeters: 1100, durationSeconds: 100,
  }).sample({ ...defaultSimulation, kmh }, Date.now())?.speed ?? 0;
  const reading = { speed: speed(12), guidance: { step: right, meters: 60 } };
  queue.setMode('minimal');
  queue.enqueue({ id: 'start', routeId: 'a', reason: 'start' }, () => true, () => undefined);
  await flush();
  queue.enqueue(turn('a', 'far', reading, 'far'), () => true, () => reading);
  context.mock.timers.tick(8_000);
  assert.deepEqual(sent, ['start']);
  queue.setMode('detailed');
  queue.enqueue(turn('a', 'early', reading, 'early'), () => true, () => reading);
  await flush();
  reading.speed = speed(60);
  queue.enqueue(turn('a', 'urgent', reading), () => true, () => reading);
  context.mock.timers.tick(2499);
  assert.deepEqual(sent, ['start', 'early']);
  context.mock.timers.tick(1);
  await flush();
  assert.deepEqual(sent, ['start', 'early', 'urgent']);
});
