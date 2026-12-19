import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { createSimulationSource, type Simulation } from '../services/gpsSimulator';
import type { LocationFix } from '../services/location';
import { createNavigation, maxFixAgeMs, type NavigationState, type NotificationMode } from '../services/navigation';
import { createNavigationNotifications } from '../services/navigationNotifications';
import { createSimulationLifecycle } from '../services/simulationLifecycle';
import type { RoutePreview } from '../services/routePlanning';
import { valhalla } from '../services/routing/valhalla';
import { navigationMessage } from '../ui/navigationMessage';
import type { useNotificationTest } from './useNotificationTest';

export function useLiveNavigation(
  foregroundAvailable: boolean,
  fix: LocationFix | undefined,
  simulation: Simulation,
  send: ReturnType<typeof useNotificationTest>['sendNavigation'],
  setSession: (active: boolean) => void,
  notificationMode: NotificationMode,
) {
  const [state, setState] = useState<NavigationState>({ status: 'idle', reliable: false });
  const [simFix, setSimFix] = useState<LocationFix>();
  const [simulator] = useState(createSimulationSource);
  const simulated = simulation.enabled;
  const manager = useMemo(() => createNavigationNotifications((read) => send(() => {
    const delivery = read();
    return delivery && navigationMessage(delivery, simulated);
  })), [send, simulated]);
  useEffect(() => manager.setMode(notificationMode), [manager, notificationMode]);

  const engine = useMemo(() => createNavigation({
    provider: simulated ? { getRoute: simulator.reroute } : valhalla,
    cooldownMs: Number(process.env.EXPO_PUBLIC_REROUTE_COOLDOWN_MS) || 15_000,
    update(value) {
      setState(value);
      if (value.status === 'idle' || value.status === 'arrived') setSession(false);
    },
    notify: manager.enqueue,
    clearNotifications: manager.clear,
    notificationMode: manager.mode,
  }), [manager, simulated, setSession, simulator]);
  const lifecycle = useMemo(() => createSimulationLifecycle({ pause: engine.pause, resume: engine.resume }), [engine]);

  useEffect(() => () => engine.end(), [engine]);
  useEffect(() => {
    if (!simulated && !foregroundAvailable) engine.pause();
  }, [foregroundAvailable, engine, simulated]);

  useEffect(() => {
    if (!simulated) return;
    const current = AppState.currentState;
    lifecycle.setForeground(current === 'active' || current === 'inactive');
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') lifecycle.setForeground(false);
      if (next === 'active') lifecycle.setForeground(true);
    });
    return () => {
      subscription.remove();
      lifecycle.clearSession();
    };
  }, [lifecycle, simulated]);

  const running = ['navigating', 'rerouting', 'error'].includes(state.status);
  const receiving = foregroundAvailable && running;
  useEffect(() => {
    if (!receiving || simulated) return;
    if (!fix) {
      engine.loseSignal();
      return;
    }
    engine.sample(fix);
    const timer = setTimeout(engine.loseSignal, Math.max(0, fix.timestamp + maxFixAgeMs - Date.now()));
    return () => clearTimeout(timer);
  }, [receiving, simulated, fix, engine]);

  useEffect(() => {
    if (!simulated) return;
    const route = state.route;
    lifecycle.update(running, route && (() => {
      const sample = simulator.sample(route, simulation, Date.now());
      setSimFix(sample);
      if (sample) engine.sample(sample);
      else engine.loseSignal();
    }));
  }, [running, simulated, state.route, simulation, engine, simulator, lifecycle]);

  function start(route: RoutePreview) {
    lifecycle.clearSession();
    simulator.reset();
    setSimFix(undefined);
    engine.start(route);
  }

  function pause() {
    lifecycle.clearSession();
    engine.pause();
  }

  function end() {
    lifecycle.clearSession();
    engine.end();
  }

  return { state, start, pause, resume: engine.resume, end, simFix };
}
