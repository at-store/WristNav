import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Appearance, useColorScheme } from 'react-native';

import { isThemePreference, resolveTheme, type ThemePreference } from '../ui/theme';

const key = 'wristnav.appearance.v1';

export function useAppearance() {
  const [preference, setPreference] = useState<ThemePreference>('dark');
  const changed = useRef(false);
  const storage = useRef(Promise.resolve());
  const system = useColorScheme();

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then((value) => {
      if (mounted && !changed.current && isThemePreference(value)) setPreference(value);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
  }, [preference]);

  function select(value: ThemePreference) {
    changed.current = true;
    setPreference(value);
    storage.current = storage.current.then(() => AsyncStorage.setItem(key, value)).catch(() => {});
  }

  return { preference, select, theme: resolveTheme(preference, system) };
}

export function useReduceMotion() {
  // Until iOS reports the preference, keep motion disabled.
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let mounted = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    }).catch(() => {});
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduced;
}
