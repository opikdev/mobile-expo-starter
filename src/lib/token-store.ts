import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

const key = 'session-token';
// Never in a backup, or on another device restored from one.
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// iOS keeps saved passwords after an app is deleted. Without this, whoever installs it again would
// still be signed in.
async function forgetTokenOfEarlierInstall() {
  const installed = new File(Paths.document, 'installed');
  if (installed.exists) return;
  await SecureStore.deleteItemAsync(key, options);
  installed.create();
}

export async function loadToken(): Promise<string | null> {
  await forgetTokenOfEarlierInstall();
  return SecureStore.getItemAsync(key, options);
}

export const saveToken = (token: string) => SecureStore.setItemAsync(key, token, options);

export const deleteToken = () => SecureStore.deleteItemAsync(key, options);
