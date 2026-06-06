/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { ColorSchemeName, Platform } from 'react-native';

export type ThemePreference = 'system' | 'dark' | 'light';
export type ResolvedTheme = 'dark' | 'light';

export type ThemeColors = {
  background: string;
  card: string;
  cardSecondary: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  primary: string;
  success: string;
  warning: string;
  danger: string;
};

export const ThemePreferences: ThemePreference[] = ['system', 'dark', 'light'];

export const themes: Record<ResolvedTheme, ThemeColors> = {
  dark: {
    background: '#0F0F14',
    card: '#161620',
    cardSecondary: '#1E1E2E',
    textPrimary: '#FFFFFF',
    textSecondary: '#A1A1AA',
    border: '#2A2A35',
    primary: '#7B7BFF',
    success: '#4ADE80',
    warning: '#F59E0B',
    danger: '#EF4444',
  },
  light: {
    background: '#F8FAFC',
    card: '#FFFFFF',
    cardSecondary: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    primary: '#6366F1',
    success: '#16A34A',
    warning: '#D97706',
    danger: '#DC2626',
  },
};

export function resolveThemePreference(
  preference: ThemePreference,
  systemColorScheme: ColorSchemeName
): ResolvedTheme {
  if (preference === 'system') {
    return systemColorScheme === 'dark' ? 'dark' : 'light';
  }

  return preference;
}

export const Colors = {
  light: {
    background: themes.light.background,
    card: themes.light.card,
    cardSecondary: themes.light.cardSecondary,
    textPrimary: themes.light.textPrimary,
    textSecondary: themes.light.textSecondary,
    border: themes.light.border,
    primary: themes.light.primary,
    success: themes.light.success,
    warning: themes.light.warning,
    danger: themes.light.danger,
    text: themes.light.textPrimary,
    tint: themes.light.primary,
    icon: themes.light.textSecondary,
    tabIconDefault: themes.light.textSecondary,
    tabIconSelected: themes.light.primary,
    muted: themes.light.textSecondary,
    accent: themes.light.primary,
  },
  dark: {
    background: themes.dark.background,
    card: themes.dark.card,
    cardSecondary: themes.dark.cardSecondary,
    textPrimary: themes.dark.textPrimary,
    textSecondary: themes.dark.textSecondary,
    border: themes.dark.border,
    primary: themes.dark.primary,
    success: themes.dark.success,
    warning: themes.dark.warning,
    danger: themes.dark.danger,
    text: themes.dark.textPrimary,
    tint: themes.dark.primary,
    icon: themes.dark.textSecondary,
    tabIconDefault: themes.dark.textSecondary,
    tabIconSelected: themes.dark.primary,
    muted: themes.dark.textSecondary,
    accent: themes.dark.primary,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
