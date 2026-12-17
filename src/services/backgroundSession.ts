import type { LocationFix } from './location';
import { createNavigation, maxFixAgeMs, type NavigationCheckpoint, type NavigationState, type NotificationMode } from './navigation';
import { createNavigationNotifications, type DeliveryCheckpoint } from './navigationNotifications';
import type { RoutePreview } from './routePlanning';
import type { NotificationScenario } from '../types/notifications';
import type { RoutingProvider } from '../types/route';
import { navigationMessage } from '../ui/navigationMessage';

type Outcome = { label: string; at: number; accepted: boolean; requestId?: string };
export type BackgroundView = {
  ready: boolean;
  ownsLocation: boolean;
  state: NavigationState;
  message?: string;
  outcome?: Outcome;
  fix?: LocationFix;
};
type Saved = {
  version: 1;
  engine: NavigationCheckpoint;
  delivery: DeliveryCheckpoint;
  mode: NotificationMode;
  claimed: string[];
  outcome?: Outcome;
};

type Dependencies = {
  provider: RoutingProvider;
  load: () => Promise<string | null>;
  save: (data: string) => Promise<void>;
  permission: (request: boolean) => Promise<boolean>;
  startLocation: () => Promise<void>;
  stopLocation: () => Promise<void>;
  locationRunning: () => Promise<boolean>;
  send: (read: () => NotificationScenario | undefined) => Promise<string | undefined>;
  now?: () => number;
  cooldownMs?: number;
};

export function createBackgroundSession(deps: Dependencies) {
  const clock = deps.now ?? Date.now;
  const listeners = new Set<() => void>();
  let view: BackgroundView = { ready: false, ownsLocation: false, state: { status: 'idle', reliable: false } };
  let mode: NotificationMode = 'standard';
  let claimed = new Set<string>();
  let writing = Promise.resolve();
  let controls = Promise.resolve();
  let initialization: Promise<void> | undefined;
  let actualTracking = false;
  let stopping: Promise<void> | undefined;
  let lastClaimAt = -Infinity;
  let expiry: ReturnType<typeof setTimeout> | undefined;

  function publish(patch: Partial<BackgroundView>) {
    view = { ...view, ...patch };
    for (const listener of listeners) listener();
  }

  function persist() {
    if (!view.ownsLocation) return;
    const delivery = manager.checkpoint();
    if (lastClaimAt > (delivery.lastSent ?? -Infinity)) delivery.lastSent = lastClaimAt;
    const checkpoint = engine.checkpoint();
    if (checkpoint.state.status === 'arrived') checkpoint.state = { status: 'idle', reliable: false };
    const data: Saved = {
      version: 1, engine: checkpoint, delivery, mode,
      claimed: [...claimed], outcome: view.outcome,
    };
    const json = JSON.stringify(data);
    const next = writing.then(() => deps.save(json));
    writing = next.catch(() => publish({ message: 'Không lưu được phiên dẫn đường.' }));
    return next;
  }

  const manager = createNavigationNotifications(async (read) => {
    const delivery = read();
    if (!view.ownsLocation || !delivery || claimed.has(delivery.event.id)) return false;
    const id = delivery.event.id;
    // Persist the claim before scheduling. A crash here can lose this alert,
    // but restoring a checkpoint will not replay it.
    claimed.add(id);
    lastClaimAt = clock();
    await persist();
    const readScenario = () => {
      const fresh = read();
      return view.ownsLocation && fresh?.event.id === id ? navigationMessage(fresh) : undefined;
    };
    const scenario = readScenario();
    if (!scenario) return false;
    try {
      const requestId = await deps.send(readScenario);
      if (!requestId) return false;
      if (view.ownsLocation && claimed.has(id)) {
        publish({ outcome: { label: scenario.title, at: clock(), accepted: true, requestId } });
      }
      return true;
    } catch {
      if (view.ownsLocation && claimed.has(id)) {
        publish({ outcome: { label: scenario.title, at: clock(), accepted: false } });
      }
      return false;
    } finally {
      // The manager records the throttle timestamp upon delivery completion.
      void Promise.resolve().then(async () => {
        await manager.flush();
        await persist();
      }).catch(() => {});
    }
  }, clock);

  const engine = createNavigation({
    provider: deps.provider, now: clock, cooldownMs: deps.cooldownMs,
    notify: manager.enqueue, clearNotifications: manager.clear, notificationMode: manager.mode,
    update(state) {
      publish({ state });
      if (['paused', 'arrived', 'idle'].includes(state.status)) clearTimeout(expiry);
      if (state.status === 'arrived') void stopTracking().catch(onTrackingError);
      void persist()?.catch(() => {});
    },
  });

  function onTrackingError() {
    publish({ message: 'Không cập nhật được trạng thái GPS nền. Hãy kiểm tra quyền vị trí.' });
  }

  async function stopTracking() {
    if (stopping) return stopping;
    if (!actualTracking) return;
    actualTracking = false;
    stopping = deps.stopLocation().catch((error) => {
      actualTracking = true;
      throw error;
    }).finally(() => { stopping = undefined; });
    return stopping;
  }

  function initialize() {
    return initialization ??= (async () => {
      try {
        const raw = await deps.load();
        const saved = raw ? JSON.parse(raw) as Partial<Saved> : undefined;
        actualTracking = await deps.locationRunning();
        if (saved?.version === 1 && saved.engine?.state.route && saved.delivery && Array.isArray(saved.claimed) &&
            !['idle', 'arrived'].includes(saved.engine.state.status) && Array.isArray(saved.engine.sent)) {
          mode = saved.mode ?? 'standard';
          claimed = new Set(saved.claimed);
          manager.setMode(mode);
          manager.restore(saved.delivery);
          lastClaimAt = saved.delivery.lastSent ?? -Infinity;
          publish({ ownsLocation: true, outcome: saved.outcome });
          engine.restore(saved.engine);
          if (view.state.status === 'paused' || !actualTracking || !await deps.permission(false)) {
            engine.pause();
            await stopTracking();
            if (saved.engine.state.status !== 'paused') {
              publish({ message: 'Phiên đã lưu. Bấm Tiếp tục để bật lại GPS nền.' });
            }
          }
        } else {
          await stopTracking();
        }
      } catch {
        engine.pause();
        await stopTracking().catch(() => {});
        publish({ message: 'Không khôi phục được phiên dẫn đường nền.' });
      } finally {
        publish({ ready: true });
      }
    })();
  }

  function control(action: () => Promise<void>) {
    const task = controls.then(async () => { await initialize(); await action(); });
    controls = task.catch(onTrackingError);
    return controls;
  }

  return {
    initialize,
    snapshot: () => view,
    setMode(nextMode: NotificationMode) {
      if (!view.ownsLocation) return;
      mode = nextMode;
      manager.setMode(mode);
      void persist()?.catch(() => {});
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    start(route: RoutePreview, nextMode: NotificationMode) {
      return control(async () => {
        if (view.ownsLocation) return;
        if (!await deps.permission(true)) {
          publish({ message: 'Cần quyền vị trí Luôn luôn để dẫn đường nền. Bạn có thể dùng chế độ tiền cảnh.' });
          return;
        }
        mode = nextMode;
        claimed = new Set();
        lastClaimAt = -Infinity;
        manager.setMode(mode);
        manager.restore({ lastSent: null });
        publish({ ownsLocation: true, message: undefined, outcome: undefined, fix: undefined });
        engine.start(route);
        try {
          await persist();
          await deps.startLocation();
          actualTracking = true;
        } catch (error) {
          engine.pause();
          await persist();
          throw error;
        }
      });
    },
    pause() {
      engine.pause();
      return control(async () => { await stopTracking(); await persist(); });
    },
    resume() {
      return control(async () => {
        if (view.state.status !== 'paused' || !view.ownsLocation) return;
        if (!await deps.permission(true)) {
          publish({ message: 'Quyền vị trí Luôn luôn chưa được cấp.' });
          return;
        }
        if (!actualTracking) await deps.startLocation();
        actualTracking = true;
        engine.resume();
        publish({ message: undefined });
        await persist();
      });
    },
    end() {
      engine.end();
      return control(async () => {
        engine.end();
        await persist();
        await stopTracking();
        publish({ ownsLocation: false, message: undefined });
      });
    },
    batch(fixes: LocationFix[], failed = false) {
      // Location batches share one engine with the foreground UI.
      return control(async () => {
        if (!view.ownsLocation || !actualTracking || ['idle', 'paused', 'arrived'].includes(view.state.status)) return;
        if (!await deps.permission(false)) {
          engine.pause();
          publish({ message: 'Quyền vị trí nền đã bị thu hồi.' });
          await stopTracking();
        } else if (failed) {
          engine.loseSignal();
          publish({ message: 'GPS nền tạm thời không khả dụng.' });
        } else {
          for (const fix of [...fixes].sort((a, b) => a.timestamp - b.timestamp)) {
            if (view.state.status === 'idle' || view.state.status === 'paused' || view.state.status === 'arrived') break;
            if (fix.timestamp <= (view.fix?.timestamp ?? 0)) continue;
            publish({ fix });
            await engine.sample(fix);
          }
          if (view.state.reliable && view.fix) {
            clearTimeout(expiry);
            expiry = setTimeout(engine.loseSignal, Math.max(0, view.fix.timestamp + maxFixAgeMs - clock()));
          }
          if (view.message && view.state.reliable) publish({ message: undefined });
        }
        await manager.flush();
        await persist();
        await stopping;
      });
    },
    checkPermission() {
      return control(async () => {
        if (view.fix && clock() - view.fix.timestamp >= maxFixAgeMs) engine.loseSignal();
        if (actualTracking && !await deps.permission(false)) {
          engine.pause();
          publish({ message: 'Quyền vị trí nền đã bị thu hồi.' });
          await stopTracking();
          await persist();
        }
      });
    },
  };
}
