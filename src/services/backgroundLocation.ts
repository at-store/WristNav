import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { createBackgroundSession } from './backgroundSession';
import { toLocationFix, waitForForegroundWatch } from './location';
import { getNotificationPermission, scheduleNotification } from './notifications';
import { valhalla } from './routing/valhalla';

const task = 'wristnav.navigation.location';
const key = 'wristnav.navigation.checkpoint.v1';
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const canUseBackgroundLocation = Platform.OS === 'ios' && !isExpoGo;

async function permission(request: boolean) {
  if (!canUseBackgroundLocation || !await TaskManager.isAvailableAsync() || !await Location.hasServicesEnabledAsync()) return false;
  let foreground = await Location.getForegroundPermissionsAsync();
  if (!foreground.granted && request && foreground.canAskAgain) foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) return false;
  let background = await Location.getBackgroundPermissionsAsync();
  if (!background.granted && request && background.canAskAgain) background = await Location.requestBackgroundPermissionsAsync();
  return background.granted && background.ios?.scope === 'always';
}

export const backgroundSession = createBackgroundSession({
  provider: valhalla,
  cooldownMs: Number(process.env.EXPO_PUBLIC_REROUTE_COOLDOWN_MS) || 15_000,
  load: () => canUseBackgroundLocation ? AsyncStorage.getItem(key) : Promise.resolve(null),
  save: (value) => AsyncStorage.setItem(key, value),
  permission,
  locationRunning: async () => canUseBackgroundLocation && await TaskManager.isAvailableAsync() &&
    await Location.hasStartedLocationUpdatesAsync(task),
  async startLocation() {
    await waitForForegroundWatch();
    if (!await Location.hasStartedLocationUpdatesAsync(task)) {
      await Location.startLocationUpdatesAsync(task, {
        accuracy: Location.Accuracy.BestForNavigation,
        distanceInterval: 0,
        activityType: Location.ActivityType.AutomotiveNavigation,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
      });
    }
  },
  async stopLocation() {
    if (await Location.hasStartedLocationUpdatesAsync(task)) await Location.stopLocationUpdatesAsync(task);
  },
  async send(read) {
    const allowed = (await getNotificationPermission()).canSchedule;
    const scenario = read();
    if (!scenario) return;
    if (!allowed) throw new Error('Chưa cấp quyền thông báo.');
    return scheduleNotification(scenario);
  },
});

if (canUseBackgroundLocation && !TaskManager.isTaskDefined(task)) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(task, async ({ data, error }) => {
    await backgroundSession.batch((data?.locations ?? []).flatMap((location) => {
      const fix = toLocationFix(location);
      return fix ? [fix] : [];
    }), Boolean(error));
  });
}
