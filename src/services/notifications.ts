import * as Notifications from 'expo-notifications';
import * as Speech from 'expo-speech';

import type { NotificationPermission, NotificationScenario, PermissionState } from '../types/notifications';
import { createNotificationTransport } from './watchTransport';

const { IosAuthorizationStatus } = Notifications;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function readState(ios: NonNullable<Notifications.NotificationPermissionsStatus['ios']>): PermissionState {
  switch (ios.status) {
    case IosAuthorizationStatus.NOT_DETERMINED:
      return 'undetermined';
    case IosAuthorizationStatus.DENIED:
      return 'denied';
    case IosAuthorizationStatus.PROVISIONAL:
      return 'limited';
    case IosAuthorizationStatus.EPHEMERAL:
      return 'temporary';
    case IosAuthorizationStatus.AUTHORIZED:
      return ios.allowsAlert === false ? 'alertsDisabled' : 'authorized';
  }
}

function readPermission(settings: Notifications.NotificationPermissionsStatus): NotificationPermission {
  if (!settings.ios) {
    throw new Error('Hãy mở WristNav bằng Expo Go trên iPhone để kiểm tra thông báo.');
  }

  const state = readState(settings.ios);
  return {
    state,
    canAskAgain: settings.canAskAgain,
    canSchedule: state !== 'denied' && state !== 'undetermined',
    lockScreenEnabled: settings.ios.allowsDisplayOnLockScreen,
  };
}

export async function getNotificationPermission() {
  return readPermission(await Notifications.getPermissionsAsync());
}

export async function requestNotificationPermission() {
  return readPermission(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true },
    }),
  );
}

const notificationTransport = createNotificationTransport((scenario) => {
  if (!scenario.delaySeconds) {
    const spoken = [scenario.title, scenario.body]
      .filter((part) => part && part !== 'WristNav')
      .join('. ')
      .replace(/[←→↑↺·]/g, ' ')
      .replace(/\[TEST\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (spoken) {
      try {
        Speech.stop();
        Speech.speak(spoken, { language: 'vi-VN', rate: 1.0 });
      } catch {}
    }
  }
  return Notifications.scheduleNotificationAsync({
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'WristNav',
      body: scenario.body,
      sound: 'default',
    },
    trigger: scenario.delaySeconds
      ? {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: scenario.delaySeconds,
          repeats: false,
        }
      : null,
  });
});

export async function scheduleNotification(scenario: NotificationScenario): Promise<string> {
  const receipt = await notificationTransport.send({ kind: 'notification', scenario });
  if (receipt.status === 'submitted') return receipt.requestId;
  throw new Error('Kênh thông báo không hỗ trợ dữ liệu này.');
}
