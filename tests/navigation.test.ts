import assert from 'node:assert/strict';
import test from 'node:test';

import { createGpsSimulator, defaultSimulation } from '../src/services/gpsSimulator';
import { createNavigation, type NavigationEvent, type NavigationState } from '../src/services/navigation';
import { matchPosition, prepareGeometry } from '../src/services/navigationGeometry';
import { previewRoute } from '../src/services/routePlanning';
import type { Coordinate, PlannedRoute, RoutingProvider } from '../src/types/route';
import { movementBearing, navigationReadouts } from '../src/ui/map/navigationReadouts';

function point(east: number, north = 0): Coordinate {
  return { latitude: north / 111_195, longitude: east / 111_195 };
}

const route: PlannedRoute = {
  paths: [[point(0), point(240), point(480)]],
  steps: [1, 10, 4].map((type, index) => ({
    id: String(index), type, instruction: 'Fixture', distanceBeforeMeters: index ? 240 : 0,
    shape: { leg: 0, index },
  })),
  distanceMeters: 480, durationSeconds: 120,
};

function setup(getRoute: RoutingProvider['getRoute'] = async () => route) {
  let now = 100_000;
  const emitted: { event: NavigationEvent; valid: () => boolean }[] = [];
  let state: NavigationState = { status: 'idle', reliable: false };
  const engine = createNavigation({
    provider: { getRoute }, update: (value) => { state = value; },
    notify: (event, valid) => emitted.push({ event, valid }), now: () => now,
  });
  engine.start(previewRoute(route, point(0), point(480)));
  return {
    engine, emitted, state: () => state,
    simulate(simulator: ReturnType<typeof createGpsSimulator>, kmh: number) {
      now += 1000;
      const fix = simulator.sample({ ...defaultSimulation, enabled: true, kmh }, now);
      if (fix) engine.sample(fix);
      return { fix, now, stats: navigationReadouts(state, fix, now) };
    },
    sample(east: number, north = 0, accuracy = 5, delay = 1000, age = 0) {
      now += delay;
      engine.sample({ coordinate: point(east, north), accuracy, timestamp: now - age, speed: 20, heading: 90 });
    },
  };
}

test('simulator feeds the engine and drives marker bearing, progress, ETA and speed together', () => {
  const run = setup();
  const simulator = createGpsSimulator(route);
  const stationary = run.simulate(simulator, 0);
  assert.equal(stationary.stats.speed, 0);
  assert.equal(movementBearing(stationary.fix, stationary.now), undefined);
  const initial = run.state().remaining ?? 0;
  for (const kmh of [12, 36, 60]) {
    const { fix, now, stats } = run.simulate(simulator, kmh);
    assert.equal(stats.speed, kmh);
    assert.equal(movementBearing(fix, now), 90);
    assert.ok(stats.eta && stats.eta > now);
  }
  assert.ok((run.state().remaining ?? Infinity) < initial);
});

test('projects onto segments and ignores a parallel segment outside the progress window', () => {
  const geometry = prepareGeometry({ ...route, paths: [[point(0), point(480), point(480, 25), point(0, 25)]] });
  const match = matchPosition(geometry, point(50, 21), 40, 60);
  assert.ok(match && Math.abs(match.along - 50) < 1);
  assert.ok(match && Math.abs(match.distance - 21) < 1);
});

test('uses along-route distance to the turn and deduplicates early and near notices', () => {
  const run = setup();
  for (const distance of [0, 30, 60, 85, 120, 160, 190, 220]) run.sample(distance);
  const turns = run.emitted.filter(({ event }) => event.reason === 'turn');
  assert.equal(turns.length, 2);
  assert.ok(turns[0].event.guidance && Math.abs(turns[0].event.guidance.meters - 210) < 1);
  assert.ok(turns[1].event.guidance && turns[1].event.guidance.meters <= 80);
  assert.ok(Math.abs((run.state().remaining ?? 0) - 260) < 1);
  const progress = run.state().progressMeters;
  run.sample(190);
  assert.equal(run.state().progressMeters, progress);
  run.sample(100, 80, 100);
  assert.equal(run.state().reliable, false);
  assert.equal(run.state().progressMeters, progress);
  assert.equal(turns[1].valid(), false);
  run.sample(230, 20);
  assert.equal(run.state().current, undefined);
  run.sample(230, 0, 5, 1_000, 12_000);
  assert.equal(run.state().reliable, false);
});

test('requires multiple separated fixes, serializes reroutes and ignores a completed stale request', async () => {
  let finish!: (value: PlannedRoute) => void;
  let signal!: AbortSignal;
  let calls = 0;
  const run = setup(async (_origin, _target, abort) => {
    calls++; signal = abort;
    return new Promise((resolve) => { finish = resolve; });
  });
  run.sample(0);
  run.sample(0, 100);
  run.sample(0, 100);
  assert.equal(calls, 0);
  run.sample(0, 100);
  run.sample(0, 100, 5, 20_000);
  assert.equal(calls, 1);
  run.engine.end();
  assert.equal(signal.aborted, true);
  finish(route);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(run.state().status, 'idle');
});

test('network failure suspends guidance and respects cooldown and Retry-After', async () => {
  let calls = 0;
  const run = setup(async () => {
    calls++;
    throw Object.assign(new Error('Offline'), { retryAt: 135_000 });
  });
  run.sample(0, 100);
  run.sample(0, 100);
  run.sample(0, 100);
  await Promise.resolve();
  assert.equal(run.state().status, 'error');
  assert.equal(run.state().next, undefined);
  run.sample(0, 100, 5, 16_000);
  assert.equal(calls, 1);
  run.sample(0, 100, 5, 5_000);
  run.sample(0, 100, 5, 6_000);
  run.sample(0, 100, 5, 6_000);
  assert.equal(calls, 2);
});

test('keeps the last estimates through pause, signal loss and checkpoint restore, then waits for a new fix', () => {
  const run = setup();
  run.sample(10);
  const { remaining, seconds } = run.state();
  assert.ok(remaining && seconds);
  run.engine.loseSignal();
  run.engine.pause();
  assert.equal(run.state().remaining, remaining);
  assert.equal(run.state().seconds, seconds);
  assert.equal(run.state().speed, undefined);
  assert.equal(run.state().eta, undefined);

  const restored = setup();
  restored.engine.restore(run.engine.checkpoint());
  assert.equal(restored.state().status, 'paused');
  assert.equal(restored.state().remaining, remaining);
  assert.equal(restored.state().seconds, seconds);
  assert.equal(restored.state().progressMeters, run.state().progressMeters);

  run.engine.resume();
  assert.equal(run.state().remaining, undefined);
  assert.equal(run.state().reliable, false);
  run.sample(30, 0, 5, 2000, 3000);
  assert.equal(run.state().reliable, false);
  run.sample(50);
  assert.ok(run.state().reliable);
  assert.ok((run.state().remaining ?? Infinity) < remaining);
  assert.ok((run.state().seconds ?? Infinity) < seconds);
  assert.equal(run.state().speed, 20);
});

test('successful reroute installs new geometry, retains the original target and announces once', async () => {
  const run = setup(async (origin, target) => {
    assert.deepEqual(target, point(480));
    return { ...route, paths: [[origin, point(240, 100), target]] };
  });
  run.sample(40);
  assert.ok((run.state().progressMeters ?? 0) > 0);
  run.sample(0, 100);
  run.sample(0, 100);
  run.sample(0, 100);
  await Promise.resolve();
  assert.equal(run.state().status, 'navigating');
  assert.equal(run.state().progressMeters, 0);
  assert.deepEqual(run.state().route?.origin, point(0, 100));
  assert.deepEqual(run.state().route?.target, point(480));
  assert.equal(run.emitted.filter(({ event }) => event.reason === 'reroute').length, 1);
  run.engine.pause();
  assert.equal(run.state().status, 'paused');
  run.engine.resume();
  assert.equal(run.state().status, 'navigating');
});

test('rerouting after crossing the via point does not request a return visit', async () => {
  let requestedVia: Coordinate | undefined;
  let calls = 0;
  const run = setup(async (origin, target, _signal, via) => {
    calls++;
    requestedVia = via;
    return { ...route, paths: [[origin, target]] };
  });
  const via = point(120);
  run.engine.start(previewRoute({ ...route, paths: [[point(0), via], [via, point(480)]],
    steps: route.steps.map((step) => ({ ...step, shape: undefined })) }, point(0), point(480), via));
  for (const distance of [0, 30, 60, 90, 120, 150]) run.sample(distance);
  assert.equal(calls, 0);
  run.sample(150, 90);
  run.sample(150, 90);
  run.sample(150, 90);
  await Promise.resolve();
  assert.equal(calls, 1);
  assert.equal(requestedVia, undefined);
  assert.equal(run.state().route?.via, undefined);
});

test('arrival requires two fixes, and simulated fixes can pause, drift, or lose signal', () => {
  const run = setup();
  for (let distance = 0; distance <= 440; distance += 40) run.sample(distance);
  run.sample(470);
  assert.notEqual(run.state().status, 'arrived');
  run.sample(480);
  assert.equal(run.state().status, 'arrived');
  assert.equal(run.emitted.filter(({ event }) => event.reason === 'arrival').length, 1);
  const simulator = createGpsSimulator(route);
  const options = { ...defaultSimulation, enabled: true };
  assert.ok(simulator.sample(options, 1000));
  assert.equal(simulator.sample({ ...options, mode: 'lost' }, 2000), undefined);
  const drifting = simulator.sample({ ...options, mode: 'offRoute' }, 3000);
  assert.ok(drifting && Math.abs(drifting.coordinate.latitude) > 0.0008);
  const noisy = { ...options, mode: 'noise' } as const;
  simulator.sample(noisy, 4000);
  assert.equal(simulator.sample(noisy, 5000)?.accuracy, 85);
  const simulatedRoute = simulator.reroute(drifting.coordinate);
  assert.deepEqual(simulatedRoute.paths[0][0], drifting.coordinate);
});
