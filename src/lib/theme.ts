import { DarkTheme, DefaultTheme } from 'expo-router';
import { useColorScheme } from 'react-native';

const light = {
  background: '#FFFFFF',
  surface: '#F4F4F5',
  text: '#18181B',
  muted: '#52525B',
  border: '#71717A',
  line: '#E4E4E7',
  primary: '#1D4ED8',
  onPrimary: '#FFFFFF',
  danger: '#B91C1C',
};

const dark: typeof light = {
  background: '#09090B',
  surface: '#18181B',
  text: '#FAFAFA',
  muted: '#A1A1AA',
  border: '#71717A',
  line: '#27272A',
  primary: '#93C5FD',
  onPrimary: '#09090B',
  danger: '#FCA5A5',
};

export const space = { small: 8, medium: 16, large: 24 };

export const useColors = () => (useColorScheme() === 'dark' ? dark : light);

export function useNavigationTheme() {
  const isDark = useColorScheme() === 'dark';
  const colors = isDark ? dark : light;
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.line,
      primary: colors.primary,
    },
  };
}
