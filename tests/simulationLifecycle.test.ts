import assert from 'node:assert/strict';
import test from 'node:test';

import { createGpsSimulator, defaultSimulation } from '../src/services/gpsSimulator';
import { createNavigation, type NavigationState } from '../src/services/navigation';
import { previewRoute } from '../src/services/routePlanning';
import { createSimulationLifecycle } from '../src/services/simulationLifecycle';
import type { PlannedRoute } from '../src/types/route';

function scenario() {
  const path = [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0.004 }];
  const route: PlannedRoute = { paths: [path], steps: [], distanceMeters: 450, durationSeconds: 50 };
  const sim = createGpsSimulator(route);
  const timers = new Set<() => void>();
  let now = 100_000;
  let schedules = 0;
  let samples = 0;
  let clearCalls = 0;
  let state: NavigationState = { status: 'idle', reliable: false };
  const notices: (() => boolean)[] = [];
  const engine = createNavigation({
    provider: { getRoute: async () => route },
    update(value) {
      state = value;
      lifecycle.update(value.status === 'navigating', tick);
    },
    notify(_event, valid) { notices.push(valid); },
    clearNotifications() { clearCalls++; return []; },
    now: () => now,
  });
  const lifecycle = createSimulationLifecycle({
    pause: engine.pause, resume: engine.resume,
    schedule(tick) {
      schedules++;
      timers.add(tick);
      return () => { timers.delete(tick); };
    },
  });

  function tick() {
    samples++;
    const fix = sim.sample({ ...defaultSimulation, enabled: true }, now);
    assert.ok(fix);
    engine.sample(fix);
  }

  lifecycle.setForeground(true);
  engine.start(previewRoute(route, path[0], path[1]));
  return {
    engine, lifecycle, timers, notices,
    state: () => state, samples: () => samples, schedules: () => schedules, cleared: () => clearCalls,
    advance(milliseconds = 1_000) {
      now += milliseconds;
      for (const tick of timers) tick();
    },
  };
}

test('system suspension keeps simulation position and invalidates old notices, then resumes without catch-up', () => {
  const run = scenario();
  run.advance();
  run.advance();
  const progress = run.state().progressMeters ?? 0;
  const cleared = run.cleared();
  const oldTick = [...run.timers][0];
  assert.ok(progress > 0);
  run.lifecycle.setForeground(false);
  assert.equal(run.state().status, 'paused');
  assert.equal(run.state().progressMeters, progress);
  assert.ok(run.cleared() > cleared);
  assert.ok(run.notices.every((valid) => !valid()));
  run.advance(15 * 60_000);
  assert.equal(run.samples(), 2);
  run.lifecycle.setForeground(true);
  oldTick();
  assert.equal(run.state().status, 'navigating');
  assert.equal(run.samples(), 2);
  run.advance();
  assert.ok(Math.abs((run.state().progressMeters ?? 0) - progress - 10) < 0.5);
  assert.equal(run.samples(), 3);
  assert.equal(run.notices.length, 1);
});

test('manual pause and end cancel the intent to resume a simulation', () => {
  const run = scenario();
  run.lifecycle.clearSession();
  run.engine.pause();
  run.lifecycle.setForeground(false);
  run.lifecycle.setForeground(true);
  assert.equal(run.state().status, 'paused');
  assert.equal(run.timers.size, 0);
  run.engine.resume();
  assert.equal(run.timers.size, 1);
  run.lifecycle.setForeground(false);
  run.lifecycle.clearSession();
  run.engine.end();
  run.lifecycle.setForeground(true);
  assert.equal(run.state().status, 'idle');
  assert.equal(run.timers.size, 0);
});

test('duplicate AppState transitions and callback refreshes keep exactly one interval', () => {
  const run = scenario();
  for (let i = 1; i <= 4; i++) {
    run.lifecycle.setForeground(true);
    run.advance();
    assert.equal(run.timers.size, 1);
    assert.equal(run.schedules(), i);
    run.lifecycle.setForeground(false);
    run.lifecycle.setForeground(false);
    assert.equal(run.timers.size, 0);
    run.lifecycle.setForeground(true);
    run.lifecycle.setForeground(true);
    assert.equal(run.timers.size, 1);
  }
  run.lifecycle.clearSession();
  assert.equal(run.timers.size, 0);
});
