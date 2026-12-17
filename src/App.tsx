import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, StatusBar, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { useNotificationTest } from './hooks/useNotificationTest';
import { MapScreen } from './screens/MapScreen';
import { NotificationTestScreen } from './screens/NotificationTestScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { palettes } from './ui/theme';
import { defaultSimulation } from './services/gpsSimulator';
import type { NotificationMode } from './services/navigation';
import { backgroundSession, canUseBackgroundLocation } from './services/backgroundLocation';
import { readGeoapifyKey, saveGeoapifyKey } from './services/geoapifySettings';

const tabs = [
  { id: 'map', label: 'Bản đồ', icon: '⌖' },
  { id: 'watch', label: 'Kiểm tra đồng hồ', icon: '◷' },
  { id: 'settings', label: 'Cài đặt', icon: '⚙' },
] as const;

function subscribeForeground(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function readForeground() {
  return AppState.currentState === 'active';
}

function WristNav() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('map');
  const foreground = useSyncExternalStore(subscribeForeground, readForeground);
  const darkMode = useColorScheme() === 'dark';
  const colors = darkMode ? palettes.dark : palettes.light;
  const notifications = useNotificationTest();
  const [simulation, setSimulation] = useState(defaultSimulation);
  const [notificationMode, setNotificationMode] = useState<NotificationMode>('standard');
  const [geoapifyKey, setGeoapifyKey] = useState<string>();
  const [keepAwake, setKeepAwake] = useState(false);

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
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View pointerEvents={tab === 'map' ? 'auto' : 'none'} style={tab === 'map' ? styles.screen : styles.covered}>
        <View style={[styles.header, { backgroundColor: colors.hero }]}>
          <Text accessibilityRole="header" style={[styles.brand, { color: colors.onHero }]}>WristNav</Text>
        </View>
        <MapScreen active={foreground && tab === 'map'} colors={colors} darkMode={darkMode} notifications={notifications}
          simulation={simulation} keepAwake={keepAwake} notificationMode={notificationMode} geoapifyKey={geoapifyKey} />
      </View>
      <View style={tab === 'watch' ? styles.screen : styles.hidden}>
        <NotificationTestScreen notifications={notifications} />
      </View>
      {tab === 'settings' && <View style={styles.screen}><SettingsScreen colors={colors} simulation={simulation}
        setSimulation={setSimulation} keepAwake={keepAwake} setKeepAwake={setKeepAwake}
        notificationMode={notificationMode} setNotificationMode={(mode) => {
          setNotificationMode(mode);
          backgroundSession.setMode(mode);
        }}
        geoapifyConfigured={Boolean(geoapifyKey)} updateGeoapifyKey={updateKey} /></View>}
      <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {tabs.map(({ id, label, icon }) => {
          const selected = tab === id;
          const color = selected ? colors.accent : colors.muted;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => setTab(id)}
              style={[styles.tab, selected && { backgroundColor: colors.accentSoft }]}
            >
              <Text accessible={false} allowFontScaling={false} style={[styles.tabIcon, { color }]}>{icon}</Text>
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
  header: { paddingHorizontal: 17, paddingVertical: 8 },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: -0.55 },
  tabs: { padding: 5, flexDirection: 'row', borderTopWidth: 1, gap: 4 },
  tab: { flex: 1, minHeight: 47, padding: 4, gap: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabIcon: { fontSize: 18, lineHeight: 21, fontWeight: '600' },
  tabLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
});
