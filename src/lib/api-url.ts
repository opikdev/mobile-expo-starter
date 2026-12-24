import Constants from 'expo-constants';
import { Platform } from 'react-native';

// pnpm dev sets the port of the sample API. A phone reaches it at the address it loaded the app
// from, because "localhost" on a phone is the phone.
function sampleApiUrl(port: string): string {
  const host =
    Platform.OS === 'web'
      ? window.location.hostname
      : Constants.expoConfig?.hostUri?.replace(/:\d+$/, '');
  return `http://${host ?? 'localhost'}:${port}`;
}

export function apiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  if (__DEV__ && process.env.EXPO_PUBLIC_SAMPLE_API_PORT) {
    return sampleApiUrl(process.env.EXPO_PUBLIC_SAMPLE_API_PORT);
  }
  throw new Error('Set EXPO_PUBLIC_API_URL to the address of your API. See docs/release.md.');
}
