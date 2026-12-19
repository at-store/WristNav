import assert from 'node:assert/strict';
import test from 'node:test';

import { createBackgroundSession } from '../src/services/backgroundSession';
import type { LocationFix } from '../src/services/location';
import { previewRoute } from '../src/services/routePlanning';
import type { RoutingProvider } from '../src/types/route';

const coordinate = (meters: number, north = 0) => ({ latitude: north / 111_195, longitude: meters / 111_195 });
const geometry = {
  paths: [[coordinate(0), coordinate(300), coordinate(600)]],
  distanceMeters: 600,
  durationSeconds: 100,
  steps: [
    { id: 'start', type: 1, instruction: 'Start', distanceBeforeMeters: 0, shape: { leg: 0, index: 0 } },
    { id: 'turn', type: 10, instruction: 'Right', distanceBeforeMeters: 300, shape: { leg: 0, index: 1 } },
  ],
};
const route = previewRoute(geometry, coordinate(0), coordinate(600));

function harness(getRoute: RoutingProvider['getRoute'] = async () => geometry) {
  let file: string | null = null;
  let running = false;
  let authorized = true;
  let starts = 0;
  let stops = 0;
  let now = 20_000;
  const received: string[] = [];
  const make = () => createBackgroundSession({
    provider: { getRoute },
    load: async () => file,
    save: async (value) => { file = value; },
    locationRunning: async () => running,
    startLocation: async () => { starts++; running = true; },
    stopLocation: async () => { stops++; running = false; },
    permission: async () => authorized,
    send: async (read) => {
      const message = read();
      if (message) received.push(message.id);
      return message ? String(received.length) : undefined;
    },
    now: () => now,
  });
  function fix(meters: number, offset = 0): LocationFix {
    now += 1_000;
    return { coordinate: coordinate(meters, offset), timestamp: now, accuracy: 5, speed: 12, heading: 90 };
  }
  return { make, fix, received, file: () => file, starts: () => starts, stops: () => stops,
    revoke: () => { authorized = false; } };
}

test('hydrates checkpoint and consumes ordered task batches without replaying a notification or starting a second subscription', async () => {
  const fixture = harness();
  const first = fixture.make();
  await first.start(route, 'standard');
  const a = fixture.fix(0);
  const b = fixture.fix(26);
  await Promise.all([first.batch([b, a]), first.checkPermission()]);
  assert.equal(first.snapshot().fix?.timestamp, b.timestamp);
  assert.equal(fixture.received.length, 1);
  assert.equal(fixture.starts(), 1);
  const saved = JSON.parse(fixture.file() ?? '{}');
  assert.equal(saved.mode, 'standard');
  assert.equal(saved.engine.latestTime, b.timestamp);
  assert.ok(saved.engine.progress > 20);
  assert.equal(first.snapshot().state.progressMeters, saved.engine.progress);
  assert.equal(saved.claimed.length, 1);
  assert.ok(!('fix' in saved));

  const restored = fixture.make();
  await restored.initialize();
  assert.equal(restored.snapshot().ownsLocation, true);
  assert.equal(restored.snapshot().state.reliable, false);
  assert.equal(restored.snapshot().state.progressMeters, saved.engine.progress);
  await restored.batch([a, b, fixture.fix(42)]);
  assert.ok((restored.snapshot().state.progressMeters ?? 0) > saved.engine.progress);
  assert.equal(fixture.starts(), 1);
  assert.equal(fixture.received.length, 1);
  await restored.pause();
  assert.equal(fixture.stops(), 1);
  await restored.batch([fixture.fix(60)]);
  assert.equal(restored.snapshot().state.status, 'paused');
  await restored.resume();
  assert.equal(fixture.starts(), 2);
  await restored.end();
  const relaunched = fixture.make();
  await relaunched.initialize();
  assert.equal(relaunched.snapshot().ownsLocation, false);
  assert.equal(fixture.starts(), 2);
});

test('denied permission prevents startup and revocation stops updates', async () => {
  const denied = harness();
  const session = denied.make();
  denied.revoke();
  await session.start(route, 'minimal');
  assert.equal(denied.starts(), 0);
  assert.match(session.snapshot().message ?? '', /Luôn luôn/);

  const active = harness();
  const running = active.make();
  await running.start(route, 'minimal');
  active.revoke();
  await running.batch([active.fix(0)]);
  assert.equal(running.snapshot().state.status, 'paused');
  assert.equal(active.stops(), 1);
  assert.equal(active.received.length, 0);
});

test('ending during background reroute aborts it before the late result can update the session', async () => {
  let captured: AbortSignal | undefined;
  let finish!: (value: typeof geometry) => void;
  let started!: () => void;
  const pending = new Promise<void>((resolve) => { started = resolve; });
  const fixture = harness(async (_origin, _target, signal) => {
    captured = signal;
    started();
    return new Promise((resolve) => { finish = resolve; });
  });
  const session = fixture.make();
  await session.start(route, 'standard');
  const batch = session.batch([fixture.fix(0, 100), fixture.fix(0, 100), fixture.fix(0, 100)]);
  await pending;
  const ending = session.end();
  assert.equal(captured?.aborted, true);
  finish(geometry);
  await Promise.all([batch, ending]);
  assert.equal(session.snapshot().state.status, 'idle');
  assert.equal(session.snapshot().ownsLocation, false);
  assert.equal(fixture.stops(), 1);
  assert.equal(fixture.received.length, 0);
});
