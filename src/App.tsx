import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Keyboard, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Map, Settings2, Watch } from './ui/icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { useNotificationTest } from './hooks/useNotificationTest';
import { MapScreen } from './screens/MapScreen';
import { NotificationTestScreen } from './screens/NotificationTestScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { palettes, radius, spacing } from './ui/theme';
import { useAppearance } from './hooks/useAppearance';
import { defaultSimulation } from './services/gpsSimulator';
import type { NotificationMode } from './services/navigation';
import { backgroundSession, canUseBackgroundLocation } from './services/backgroundLocation';
import { readGeoapifyKey, saveGeoapifyKey } from './services/geoapifySettings';
import { geoapifyKey as bundledGeoapifyKey } from './services/placeSearch';

const tabs = [
  { id: 'map', label: 'Bản đồ', icon: Map },
  { id: 'watch', label: 'Đồng hồ', icon: Watch },
  { id: 'settings', label: 'Cài đặt', icon: Settings2 },
] as const;

function subscribeAppState(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function readAppState() {
  return AppState.currentState ?? null;
}

function WristNav() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('map');
  const appState = useSyncExternalStore(subscribeAppState, readAppState);
  const appearance = useAppearance();
  const darkMode = appearance.theme === 'dark';
  const colors = darkMode ? palettes.dark : palettes.light;
  const notifications = useNotificationTest();
  const [simulation, setSimulation] = useState(defaultSimulation);
  const [notificationMode, setNotificationMode] = useState<NotificationMode>('standard');
  const [geoapifyKey, setGeoapifyKey] = useState<string>();
  const [keepAwake, setKeepAwake] = useState(false);
  const [biasAllowed, setBiasAllowed] = useState(false);
  const [preferBackground, setPreferBackground] = useState(false);
  const [speedLimit, setSpeedLimit] = useState(0);

  useEffect(() => {
    if (canUseBackgroundLocation) {
      void readGeoapifyKey().then((key) => setGeoapifyKey((current) => current ?? key ?? '')).catch(() => {});
    }
  }, []);

  async function updateKey(value: string) {
    const key = value.trim();
    await saveGeoapifyKey(key);
    setGeoapifyKey(key);
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.screen, { backgroundColor: colors.surface }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View accessibilityElementsHidden={tab !== 'map'} pointerEvents={tab === 'map' ? 'auto' : 'none'}
        style={tab === 'map' ? styles.screen : styles.covered}>
        <MapScreen appState={appState} mapVisible={tab === 'map'} colors={colors} darkMode={darkMode} notifications={notifications}
          simulation={simulation} keepAwake={keepAwake} notificationMode={notificationMode} geoapifyKey={geoapifyKey}
          biasAllowed={biasAllowed} preferBackground={preferBackground} speedLimit={speedLimit} />
      </View>
      <View style={tab === 'watch' ? styles.screen : styles.hidden}>
        <NotificationTestScreen notifications={notifications} colors={colors} active={tab === 'watch'} />
      </View>
      {tab === 'settings' && <View style={styles.screen}><SettingsScreen colors={colors} simulation={simulation}
        setSimulation={setSimulation} keepAwake={keepAwake} setKeepAwake={setKeepAwake}
        notificationMode={notificationMode} setNotificationMode={(mode) => {
          setNotificationMode(mode);
          backgroundSession.setMode(mode);
        }}
        geoapifyConfigured={Boolean(geoapifyKey ?? bundledGeoapifyKey)} updateGeoapifyKey={updateKey} darkMode={darkMode}
        appearance={appearance.preference} setAppearance={appearance.select}
        biasAllowed={biasAllowed} setBiasAllowed={setBiasAllowed}
        preferBackground={preferBackground} setPreferBackground={setPreferBackground}
        speedLimit={speedLimit} setSpeedLimit={setSpeedLimit} /></View>}
      <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {tabs.map(({ id, label, icon: Icon }) => {
          const selected = tab === id;
          const color = selected ? colors.accent : colors.muted;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => {
                if (tab === 'map' && id !== 'map') Keyboard.dismiss();
                setTab(id);
              }}
              style={styles.tab}
            >
              <View style={[styles.indicator, selected && { backgroundColor: colors.accentSoft }]}>
                <Icon color={color} size={21} />
              </View>
              <Text style={[styles.tabLabel, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><WristNav /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hidden: { display: 'none' },
  covered: { ...StyleSheet.absoluteFill, opacity: 0 },
  tabs: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.xs },
  tab: { flex: 1, minHeight: 52, padding: spacing.xs, gap: 2, alignItems: 'center', justifyContent: 'center' },
  indicator: { width: 49, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
});
