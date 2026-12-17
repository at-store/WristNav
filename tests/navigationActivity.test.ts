import assert from 'node:assert/strict';
import test from 'node:test';

import { createGpsSimulator, defaultSimulation, type Simulation } from '../src/services/gpsSimulator';
import { createNavigation, type NavigationState } from '../src/services/navigation';
import { navigationActivity } from '../src/services/navigationActivity';
import { createNavigationNotifications } from '../src/services/navigationNotifications';
import { previewRoute } from '../src/services/routePlanning';
import type { Coordinate, PlannedRoute } from '../src/types/route';
import { resolveTheme } from '../src/ui/theme';

const activity = {
  appState: 'active',
  mapVisible: true,
  foregroundSession: true,
  simulated: false,
  backgroundReady: true,
  backgroundOwnsLocation: false,
  startingBackground: false,
};

test('moving away from the map stops map work while keeping the active GPS source', () => {
  assert.deepEqual(navigationActivity(activity), {
    mapActive: true, foregroundAvailable: true, watchForeground: true,
  });
  const hidden = { ...activity, mapVisible: false };
  assert.deepEqual(navigationActivity(hidden), {
    mapActive: false, foregroundAvailable: true, watchForeground: true,
  });
  assert.equal(navigationActivity({ ...hidden, foregroundSession: false }).watchForeground, false);
  assert.equal(navigationActivity({ ...hidden, simulated: true }).watchForeground, false);
  assert.equal(navigationActivity({ ...hidden, appState: 'inactive' }).foregroundAvailable, true);
  assert.equal(navigationActivity({ ...hidden, appState: 'background' }).foregroundAvailable, false);
});

test('restoring, starting or owning native background location prevents a foreground watcher', () => {
  assert.equal(navigationActivity({ ...activity, backgroundReady: false }).watchForeground, false);
  assert.equal(navigationActivity({ ...activity, startingBackground: true }).watchForeground, false);
  for (const appState of ['active', 'inactive', 'background']) {
    assert.deepEqual(navigationActivity({ ...activity, appState, backgroundOwnsLocation: true }), {
      mapActive: appState === 'active', foregroundAvailable: false, watchForeground: false,
    });
  }
});

test('a simulated trip keeps its selected route, progress, ETA and queued guidance across tab and theme changes', async () => {
  const point = (meters: number): Coordinate => ({ latitude: 0, longitude: meters / 111_195 });
  const route: PlannedRoute = {
    paths: [[point(0), point(240), point(480)]],
    steps: [1, 10, 4].map((type, index) => ({
      id: String(index), type, instruction: 'Fixture', distanceBeforeMeters: index ? 240 : 0,
      shape: { leg: 0, index },
    })),
    distanceMeters: 480, durationSeconds: 120,
  };
  let now = 100_000;
  let state: NavigationState = { status: 'idle', reliable: false };
  let reroutes = 0;
  const delivered: string[] = [];
  const manager = createNavigationNotifications(async (read) => {
    const notice = read();
    if (!notice) return false;
    delivered.push(notice.event.reason);
    return true;
  }, () => now);
  const engine = createNavigation({
    provider: { getRoute: async (origin, target) => {
      reroutes++;
      return { ...route, paths: [[origin, point(240), target]] };
    } },
    update: (value) => { state = value; }, now: () => now,
    notify: manager.enqueue, clearNotifications: manager.clear,
  });
  const selected = previewRoute(route, point(0), point(480));
  const simulator = createGpsSimulator(route);
  const sample = (screen: Partial<typeof activity>, mode: Simulation['mode'] = 'normal') => {
    const { foregroundAvailable } = navigationActivity({ ...activity, simulated: true, ...screen });
    if (!foregroundAvailable) {
      engine.pause();
      return;
    }
    if (state.status === 'paused') return;
    const fix = simulator.sample({ ...defaultSimulation, enabled: true, kmh: 72, mode }, now += 1_000);
    assert.ok(fix);
    engine.sample(fix);
  };

  engine.start(selected);
  sample({});
  await manager.flush();
  const initialDistance = state.remaining ?? 0;
  const initialEta = state.eta;
  for (const theme of ['light', 'dark', 'system'] as const) {
    assert.ok(resolveTheme(theme, 'light'));
    sample({ mapVisible: false });
  }
  sample({ mapVisible: false, appState: 'inactive' });
  assert.equal(state.status, 'navigating');
  assert.equal(state.route, selected);
  assert.equal(reroutes, 0);
  assert.ok((state.remaining ?? Infinity) < initialDistance);
  assert.notEqual(state.eta, initialEta);
  assert.deepEqual(delivered, ['start']);
  // The turn remains queued until the cooldown expires, with the GPS fix still current.
  now += 2_000;
  manager.setMode('standard');
  await manager.flush();
  assert.deepEqual(delivered, ['start', 'turn']);
  sample({});

  engine.pause();
  const pausedDistance = state.remaining;
  sample({ mapVisible: false });
  sample({});
  assert.equal(state.status, 'paused');
  assert.equal(state.remaining, pausedDistance);
  engine.resume();
  sample({});
  assert.equal(state.status, 'navigating');
  assert.ok(state.reliable);
  for (let fix = 0; fix < 3; fix++) sample({ mapVisible: false }, 'offRoute');
  assert.equal(state.status, 'rerouting');
  await Promise.resolve();
  assert.equal(reroutes, 1);
  assert.deepEqual(state.route?.target, selected.target);
  sample({ appState: 'background', mapVisible: false });
  sample({});
  assert.equal(state.status, 'paused');
  engine.end();
});
