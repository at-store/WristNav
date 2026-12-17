import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import {
  getNotificationPermission,
  requestNotificationPermission,
  scheduleNotification,
} from '../services/notifications';
import type {
  NotificationLogEntry,
  NotificationPermission,
  NotificationScenario,
} from '../types/notifications';

const maxLogEntries = 30;

export function useNotificationTest() {
  const [permission, setPermission] = useState<NotificationPermission>();
  const [busy, setBusy] = useState(false);
  const [journal, setJournal] = useState<NotificationLogEntry[]>([]);
  const activeOperation = useRef(false);
  const nextLogId = useRef(0);
  const deliveryQueue = useRef<Promise<void>>(Promise.resolve());

  const addLog = useCallback((entry: NotificationLogEntry) => {
    setJournal((previous) => [entry, ...previous].slice(0, maxLogEntries));
  }, []);

  const run = useCallback(async (label: string, operation: () => Promise<NotificationLogEntry | void>) => {
    if (activeOperation.current) return;

    activeOperation.current = true;
    setBusy(true);
    try {
      return await operation();
    } catch (error) {
      const entry: NotificationLogEntry = {
        id: ++nextLogId.current,
        time: new Date(),
        label,
        result: 'error',
        message: error instanceof Error ? error.message : 'Đã xảy ra lỗi. Hãy thử lại.',
      };
      addLog(entry);
      return entry;
    } finally {
      activeOperation.current = false;
      setBusy(false);
    }
  }, [addLog]);

  const refreshPermission = useCallback(async () => {
    try {
      const current = await getNotificationPermission();
      setPermission(current);
      return current;
    } catch (error) {
      setPermission(undefined);
      throw error;
    }
  }, []);

  const checkPermission = useCallback(() => {
    return run('Kiểm tra quyền thông báo', async () => {
      await refreshPermission();
    });
  }, [refreshPermission, run]);

  useEffect(() => {
    void checkPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkPermission();
    });
    return () => subscription.remove();
  }, [checkPermission]);

  function requestPermission() {
    return run('Xin quyền thông báo', async () => {
      const current = await refreshPermission();
      if ((current.state === 'undetermined' || current.state === 'denied' || current.state === 'limited') &&
          current.canAskAgain) {
        setPermission(await requestNotificationPermission());
      }
    });
  }

  function openSettings() {
    return run('Mở Cài đặt iOS', () => Linking.openSettings());
  }

  const scheduleAndLog = useCallback((read: () => NotificationScenario | undefined) => {
    const delivery = deliveryQueue.current.then(async () => {
      if (!read()) return;
      const current = await refreshPermission();
      const scenario = read();
      if (!scenario) return;
      if (!current.canSchedule) {
        throw new Error('Hãy cấp quyền thông báo cho Expo Go trước khi gửi.');
      }

      const requestId = await scheduleNotification(scenario);
      const entry: NotificationLogEntry = {
        id: ++nextLogId.current,
        time: new Date(),
        label: scenario.title,
        result: 'scheduled',
        requestId,
        delaySeconds: scenario.delaySeconds,
      };
      addLog(entry);
      return entry;
    });
    deliveryQueue.current = delivery.then(() => {}, () => {});
    return delivery;
  }, [refreshPermission, addLog]);

  function send(scenario: NotificationScenario) {
    return run(scenario.title, () => scheduleAndLog(() => scenario));
  }

  const sendNavigation = useCallback(async (read: () => NotificationScenario | undefined) => {
    try {
      return Boolean(await scheduleAndLog(read));
    } catch (error) {
      const scenario = read();
      if (!scenario) return false;
      addLog({
        id: ++nextLogId.current, time: new Date(), label: scenario.title,
        result: 'error', message: error instanceof Error ? error.message : 'Không gửi được thông báo.',
      });
      return false;
    }
  }, [scheduleAndLog, addLog]);

  return { permission, busy, journal, checkPermission, requestPermission, openSettings, send, sendNavigation };
}
