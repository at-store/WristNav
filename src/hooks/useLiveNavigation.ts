import { useEffect, useMemo, useState } from 'react';

import { createSimulationSource, type Simulation } from '../services/gpsSimulator';
import type { LocationFix } from '../services/location';
import { createNavigation, maxFixAgeMs, type NavigationState } from '../services/navigation';
import type { RoutePreview } from '../services/routePlanning';
import { valhalla } from '../services/routing/valhalla';
import { formatDistance, stepNotification } from '../ui/routeInstructions';
import type { useNotificationTest } from './useNotificationTest';

const messages = {
  start: 'Bắt đầu dẫn đường', reroute: 'Đã tính lại tuyến đường', arrival: 'Đã đến điểm đích', turn: 'Sắp tới ngã rẽ',
};

export function useLiveNavigation(
  active: boolean,
  fix: LocationFix | undefined,
  simulation: Simulation,
  send: ReturnType<typeof useNotificationTest>['sendNavigation'],
  setSession: (active: boolean) => void,
) {
  const [state, setState] = useState<NavigationState>({ status: 'idle', reliable: false });
  const [simFix, setSimFix] = useState<LocationFix>();
  const [simulator] = useState(createSimulationSource);
  const simulated = simulation.enabled;

  const engine = useMemo(() => createNavigation({
    provider: simulated ? { getRoute: simulator.reroute } : valhalla,
    cooldownMs: Number(process.env.EXPO_PUBLIC_REROUTE_COOLDOWN_MS) || 15_000,
    update(value) {
      setState(value);
      if (value.status === 'idle' || value.status === 'arrived') setSession(false);
    },
    notify(event, valid) {
      const { guidance } = event;
      const body = guidance ? stepNotification({ ...guidance.step, distanceBeforeMeters: guidance.meters }, 0).body
        : messages[event.reason];
      const reason = guidance ? `${messages.turn} - ngưỡng ${formatDistance(event.threshold ?? guidance.meters)}` : messages[event.reason];
      const prefix = simulated ? 'MÔ PHỎNG - ' : '';
      void send({ id: event.id, title: prefix + reason, body: prefix + body, detail: '', icon: '' }, valid);
    },
  }), [send, simulated, setSession, simulator]);

  useEffect(() => () => engine.end(), [engine]);
  useEffect(() => {
    if (active) return () => engine.pause();
  }, [active, engine]);

  const receiving = active && ['navigating', 'rerouting', 'error'].includes(state.status);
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
    if (!receiving || !simulated || !state.route) return;
    const route = state.route;
    const tick = () => {
      const sample = simulator.sample(route, simulation, Date.now());
      setSimFix(sample);
      if (sample) engine.sample(sample);
      else engine.loseSignal();
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [receiving, simulated, state.route, simulation, engine, simulator]);

  function start(route: RoutePreview) {
    simulator.reset();
    setSimFix(undefined);
    engine.start(route);
  }

  return { state, start, pause: engine.pause, resume: engine.resume, end: engine.end, simFix };
}
