import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState, Platform } from 'react-native';
import { ApiError } from './problem';

export const queryClient = new QueryClient({
  defaultOptions: {
    mutations: { networkMode: 'always' },
    queries: {
      // Try even when the phone says it's offline, so people see a message instead of waiting.
      networkMode: 'always',
      refetchOnReconnect: true,
      staleTime: 30_000,
      // Trying again can't fix a request that the API refused.
      retry: (failures, error) =>
        failures < 2 && !(error instanceof ApiError && error.status < 500),
    },
  },
});

// Loads fresh data when someone comes back to the app or gets their connection back. Browsers do
// this by themselves.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
  onlineManager.setEventListener((setOnline) => {
    const subscription = Network.addNetworkStateListener(({ isConnected }) =>
      setOnline(isConnected !== false),
    );
    return () => subscription.remove();
  });
}
