import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'System' | 'Light' | 'Dark';

export type ThemeColors = {
  background: string;
  screen: string;
  card: string;
  border: string;
  text: string;
  subText: string;
  muted: string;
  iconBg: string;
  separator: string;
  headerBg: string;
  headerSub: string;
  accent: string;
  accentIcon: string;
  selectedBg: string;
  optionText: string;
  panelBorder: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  sectionTitle: string;
  chevron: string;
  danger: string;
  dangerIconBg: string;
  avatarBg: string;
  logoBg: string;
};

export const LIGHT_COLORS: ThemeColors = {
  background: '#F7F5FF',
  screen: '#F7F5FF',
  card: '#FFFFFF',
  border: '#E8E2FF',
  text: '#17163E',
  subText: '#666D94',
  muted: '#62698F',
  iconBg: '#F0E9FF',
  separator: '#ECE8FA',
  headerBg: '#7138EA',
  headerSub: '#E9DDFF',
  accent: '#7C3AED',
  accentIcon: '#7C3AED',
  selectedBg: '#EFE7FF',
  optionText: '#555B7D',
  panelBorder: '#000000',
  inputBg: '#FFFFFF',
  inputBorder: '#E5DDF8',
  inputText: '#20183B',
  sectionTitle: '#5B6087',
  chevron: '#777DA0',
  danger: '#DC2626',
  dangerIconBg: '#FFE8EA',
  avatarBg: '#EAE0FF',
  logoBg: '#9666F0',
};

export const DARK_COLORS: ThemeColors = {
  background: '#0F0D1F',
  screen: '#0F0D1F',
  card: '#1C1930',
  border: '#2E2950',
  text: '#F5F3FF',
  subText: '#A9A6C7',
  muted: '#A9A6C7',
  iconBg: '#2A2448',
  separator: '#2E2950',
  headerBg: '#5B21B6',
  headerSub: '#D9CCFF',
  accent: '#8B5CF6',
  accentIcon: '#A78BFA',
  selectedBg: '#2E2650',
  optionText: '#C9C5E6',
  panelBorder: '#8D89B3',
  inputBg: '#15132A',
  inputBorder: '#2E2950',
  inputText: '#F5F3FF',
  sectionTitle: '#A9A6C7',
  chevron: '#8D89B3',
  danger: '#F87171',
  dangerIconBg: '#3A1F2A',
  avatarBg: '#2A2448',
  logoBg: '#7C3AED',
};

const lightToDark: Record<string, string> = {};
(Object.keys(LIGHT_COLORS) as (keyof ThemeColors)[]).forEach(key => {
  const light = LIGHT_COLORS[key];
  if (light) lightToDark[light.toUpperCase()] = DARK_COLORS[key];
});

const EXTRA_MAP: Record<string, string> = {
  '#E8EDF3': '#141223',
  'RGBA(30,30,30,0.85)': 'rgba(20,18,35,0.92)',
  'RGBA(30,30,30,0.95)': 'rgba(20,18,35,0.97)',
  'RGBA(255,255,255,0.4)': 'rgba(255,255,255,0.25)',
  '#FFFFFF': '#F5F3FF',
  '#111827': '#0F0D1F',
};

let darkActive = false;

export function t(hex: string): string {
  const upper = hex.toUpperCase();
  if (!darkActive) return hex;
  return EXTRA_MAP[upper] ?? lightToDark[upper] ?? hex;
}

export type ThemeContextValue = {
  mode: ThemeMode;
  colors: ThemeColors;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('System');

  const setMode = (next: ThemeMode) => {
    setModeState(next);
  };

  const isDark =
    mode === 'Dark' || (mode === 'System' && systemScheme === 'dark');

  darkActive = isDark;

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      setMode,
      isDark,
      colors: isDark ? DARK_COLORS : LIGHT_COLORS,
    }),
    [mode, isDark],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}

export function withTheme<P extends object>(
  Component: React.ComponentType<P & { theme: ThemeColors }>,
) {
  return function Themed(props: P) {
    const { colors } = useTheme();
    return <Component {...props} theme={colors} />;
  };
}