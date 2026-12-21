import { useState, useSyncExternalStore } from 'react';
import { Activity, Bell, Compass, ExternalLink, KeyRound, Layers, LocateFixed, Monitor, Moon, Sun } from '../ui/icons';
import { Linking, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { backgroundSession, canUseBackgroundLocation, isExpoGo } from '../services/backgroundLocation';
import type { Simulation } from '../services/gpsSimulator';
import type { NotificationMode } from '../services/navigation';
import { notificationModes } from '../services/navigationNotifications';
import { routingEndpoint } from '../services/routing/valhalla';
import { Action, ChoiceGroup, Panel, ScreenScroll, SettingRow } from '../ui/components';
import { Dialog } from '../ui/Dialog';
import { radius, spacing, type Palette, type ThemePreference } from '../ui/theme';
import Constants from 'expo-constants';

const themeOptions = [{ value: 'dark', label: 'Tối' }, { value: 'light', label: 'Sáng' },
  { value: 'system', label: 'Hệ thống' }] as const;
const simulationModes = [{ value: 'normal', label: 'Dọc tuyến' }, { value: 'offRoute', label: 'Lệch tuyến' },
  { value: 'noise', label: 'GPS nhiễu' }, { value: 'lost', label: 'Mất GPS' }] as const;
const speeds = [12, 36, 60].map((value) => ({ value, label: `${value} km/h` }));
const speedLimits = [
  { value: 0, label: 'Tắt' },
  { value: 40, label: '40' },
  { value: 50, label: '50' },
  { value: 60, label: '60' },
  { value: 80, label: '80' },
] as const;

export function SettingsScreen({ colors, darkMode, simulation, setSimulation, keepAwake, setKeepAwake, notificationMode,
  setNotificationMode, geoapifyConfigured, updateGeoapifyKey, appearance, setAppearance, biasAllowed, setBiasAllowed,
  preferBackground, setPreferBackground, speedLimit, setSpeedLimit }: {
  colors: Palette;
  darkMode: boolean;
  simulation: Simulation;
  setSimulation: (value: Simulation) => void;
  keepAwake: boolean;
  setKeepAwake: (value: boolean) => void;
  notificationMode: NotificationMode;
  setNotificationMode: (value: NotificationMode) => void;
  geoapifyConfigured: boolean;
  updateGeoapifyKey: (value: string) => Promise<void>;
  appearance: ThemePreference;
  setAppearance: (mode: ThemePreference) => void;
  biasAllowed: boolean;
  setBiasAllowed: (value: boolean) => void;
  preferBackground: boolean;
  setPreferBackground: (value: boolean) => void;
  speedLimit: number;
  setSpeedLimit: (value: number) => void;
}) {
  const [keyInput, setKeyInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string>();
  const [details, setDetails] = useState<'diagnostics' | 'licenses'>();
  const background = useSyncExternalStore(backgroundSession.subscribe, backgroundSession.snapshot);

  async function saveKey(value: string) {
    setSaving(true);
    setMessage(undefined);
    try {
      await updateGeoapifyKey(value);
      setKeyInput('');
    } catch {
      setMessage('Không lưu được API key. Hãy thử lại.');
    } finally {
      setSaving(false);
    }
  }

  function openURL(url: string) {
    void Linking.openURL(url).catch(() => setMessage('Không mở được liên kết.'));
  }

  const releaseVersion = Constants.expoConfig?.extra?.releaseVersion;
  const version = typeof releaseVersion === 'string' ? releaseVersion : Constants.expoConfig?.version ?? '0.3.4';
  const themeIcon = appearance === 'system' ? Monitor : darkMode ? Moon : Sun;

  return (
    <ScreenScroll title="Cài đặt" colors={colors}>
      <Panel title="Dẫn đường" colors={colors}>
        <SettingRow icon={Bell} label="Mức thông báo" colors={colors} />
        <ChoiceGroup label="Mức thông báo" choices={notificationModes} value={notificationMode} onSelect={setNotificationMode} colors={colors} />
        <SettingRow icon={Activity} label="Cảnh báo tốc độ (km/h)" colors={colors} />
        <ChoiceGroup label="Cảnh báo tốc độ" choices={speedLimits} value={speedLimit} onSelect={setSpeedLimit} colors={colors} />
        <SettingRow icon={Sun} label="Giữ màn hình sáng" colors={colors} control={
          <Switch accessibilityLabel="Giữ màn hình sáng" value={keepAwake} onValueChange={setKeepAwake} trackColor={{ true: colors.accent }} />
        } />
        <SettingRow icon={Compass} label="Ưu tiên GPS nền" detail={isExpoGo ? 'Chỉ có trong bản iOS độc lập' : 'Xếp GPS nền lên đầu khi bắt đầu một phiên mới'}
          colors={colors} control={<Switch accessibilityLabel="Ưu tiên GPS nền" disabled={!canUseBackgroundLocation}
            value={preferBackground} onValueChange={setPreferBackground} trackColor={{ true: colors.accent }} />} />
        <SettingRow icon={LocateFixed} label="Ưu tiên tìm gần tôi" detail="Gửi vị trí hiện tại để Geoapify xếp hạng kết quả" colors={colors}
          control={<Switch accessibilityLabel="Ưu tiên tìm gần tôi" value={biasAllowed} onValueChange={setBiasAllowed} trackColor={{ true: colors.accent }} />} />
      </Panel>
      <Panel title="Giao diện" colors={colors}>
        <SettingRow icon={themeIcon} label="Chế độ màu" colors={colors} />
        <ChoiceGroup label="Giao diện" choices={themeOptions} value={appearance} onSelect={setAppearance} colors={colors} />
      </Panel>
      <Panel title="Dịch vụ bản đồ" colors={colors}>
        <SettingRow icon={KeyRound} label="Geoapify API Key"
          detail={geoapifyConfigured ? 'Đã cấu hình' : isExpoGo ? 'Chưa cấu hình trong môi trường Expo Go' : 'Chưa có key. Đang dùng tìm địa chỉ iOS'}
          colors={colors} />
        {canUseBackgroundLocation && <>
          <TextInput accessibilityLabel="Geoapify API key" placeholder="Nhập key mới" placeholderTextColor={colors.muted}
            keyboardAppearance={darkMode ? 'dark' : 'light'}
            secureTextEntry autoCapitalize="none" autoCorrect={false} value={keyInput} onChangeText={setKeyInput}
            style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.raised }]} />
          <View style={styles.buttons}>
            <Action label="Lưu key" variant="primary" colors={colors} disabled={saving || !keyInput.trim()} onPress={() => void saveKey(keyInput)} />
            <Action label="Xóa key" colors={colors} disabled={saving || !geoapifyConfigured} onPress={() => void saveKey('')} />
          </View>
        </>}
        <SettingRow icon={Layers} label="Valhalla" detail="Định tuyến xe máy · OpenStreetMap" colors={colors} />
        {message && <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{message}</Text>}
      </Panel>
      <Panel title="Công cụ phát triển" colors={colors}>
        <SettingRow icon={Activity} label="Mô phỏng GPS" colors={colors} control={
          <Switch accessibilityLabel="Mô phỏng GPS" value={simulation.enabled} trackColor={{ true: colors.accent }}
            onValueChange={(enabled) => setSimulation({ ...simulation, enabled })} />
        } />
        {simulation.enabled && <>
          <ChoiceGroup label="Tốc độ mô phỏng" choices={speeds} value={simulation.kmh}
            onSelect={(kmh) => setSimulation({ ...simulation, kmh })} colors={colors} />
          <ChoiceGroup label="Tín hiệu GPS mô phỏng" choices={simulationModes} value={simulation.mode}
            onSelect={(mode) => setSimulation({ ...simulation, mode })} colors={colors} />
          <Text style={{ color: colors.muted }}>Quay lại Bản đồ để bắt đầu hoặc tiếp tục dẫn đường.</Text>
        </>}
        <Action label="Chẩn đoán ứng dụng" colors={colors} onPress={() => setDetails('diagnostics')} />
      </Panel>
      <Panel title="Thông tin" colors={colors}>
        <SettingRow icon={Compass} label={`WristNav ${version}`} colors={colors} />
        <Action icon={ExternalLink} label="GitHub" colors={colors} onPress={() => openURL('https://github.com/hoangpixel/WristNav')} />
        <Action label="Nguồn dữ liệu và giấy phép" colors={colors} onPress={() => setDetails('licenses')} />
      </Panel>
      {details && <Dialog title={details === 'diagnostics' ? 'Chẩn đoán ứng dụng' : 'Nguồn dữ liệu và giấy phép'}
        colors={colors} onClose={() => setDetails(undefined)}>
        {details === 'diagnostics' ? <>
          <Text style={{ color: colors.text }}>{isExpoGo ? 'Expo Go · GPS tiền cảnh' : 'WristNav iOS độc lập'}</Text>
          <Text style={{ color: colors.muted }}>GPS nền: {background.ownsLocation ? 'Có phiên đang lưu' : 'Chưa có phiên'}</Text>
          <Text selectable style={{ color: colors.muted }}>{routingEndpoint}</Text>
          <Action label="Mở quyền iOS" colors={colors} onPress={() => void Linking.openSettings().catch(() => {
            setDetails(undefined); setMessage('Không mở được Cài đặt iOS.');
          })} />
        </> : <>
          <Action label="© OpenStreetMap contributors · ODbL" colors={colors} onPress={() => openURL('https://www.openstreetmap.org/copyright')} />
          <Action label="Valhalla · MIT" colors={colors} onPress={() => openURL('https://github.com/valhalla/valhalla/blob/master/LICENSE.md')} />
          <Action label="Lucide · ISC" colors={colors} onPress={() => openURL('https://lucide.dev/license')} />
          <Action label="Geoapify" colors={colors} onPress={() => openURL('https://www.geoapify.com/')} />
        </>}
        <Action label="Đóng" colors={colors} onPress={() => setDetails(undefined)} />
      </Dialog>}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, minHeight: 46, paddingHorizontal: spacing.md, fontSize: 16 },
});
