import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';

import {
  resolveThemePreference,
  ThemePreference,
  ThemePreferences,
  themes,
} from '@/constants/theme';

const THEME_STORAGE_KEY = 'lifeneast.theme.preference';

let themePreference: ThemePreference = 'system';
let hasHydrated = false;
const listeners = new Set<() => void>();

function isThemePreference(value: string | null): value is ThemePreference {
  return ThemePreferences.includes(value as ThemePreference);
}

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return themePreference;
}

export async function hydrateThemePreference() {
  if (hasHydrated) {
    return;
  }

  try {
    const storedPreference = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(storedPreference)) {
      themePreference = storedPreference;
    }
  } finally {
    hasHydrated = true;
    emitChange();
  }
}

export function setThemePreference(nextPreference: ThemePreference) {
  themePreference = nextPreference;
  hasHydrated = true;
  emitChange();
  AsyncStorage.setItem(THEME_STORAGE_KEY, nextPreference).catch(() => undefined);
}

export function cycleThemePreference() {
  const currentIndex = ThemePreferences.indexOf(themePreference);
  const nextIndex = (currentIndex + 1) % ThemePreferences.length;
  setThemePreference(ThemePreferences[nextIndex]);
}

export function useThemePreference() {
  const preference = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    hydrateThemePreference();
  }, []);

  return preference;
}

export function useAppTheme() {
  const preference = useThemePreference();
  const systemColorScheme = useColorScheme();
  const scheme = resolveThemePreference(preference, systemColorScheme);

  return {
    colors: themes[scheme],
    preference,
    scheme,
    setPreference: setThemePreference,
  };
}
