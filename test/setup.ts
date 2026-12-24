import { onlineManager } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import { createSampleApi } from '../scripts/sample-api.ts';

// The phone's own parts, which don't exist here.
export const mockSecureStore = new Map<string, string>();
export const mockFiles = new Set<string>();

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: async (key: string) => mockSecureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));

jest.mock('expo-file-system', () => ({
  Paths: { document: '' },
  File: class {
    name: string;
    constructor(_folder: string, name: string) {
      this.name = name;
    }
    get exists() {
      return mockFiles.has(this.name);
    }
    create() {
      mockFiles.add(this.name);
    }
  },
}));

jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

jest.mock('expo-network', () => {
  const network = {
    report: (_isConnected: boolean) => {},
    addNetworkStateListener(listener: (state: { isConnected: boolean }) => void) {
      network.report = (isConnected) => listener({ isConnected });
      return { remove() {} };
    },
  };
  return network;
});

// Every test gets its own copy of the sample API, and calls it without a network.
const fresh = () => ({
  api: createSampleApi(),
  offline: false,
  // The API does its work, but the phone never hears back.
  loseNextAnswer: false,
  // Holds back the answer to requests of this kind until the test says so.
  hold: undefined as { method: string; until: Promise<void> } | undefined,
  requests: [] as Request[],
});
export const server = fresh();

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
  mockSecureStore.clear();
  mockFiles.clear();
  mockFiles.add('installed');
  Object.assign(server, fresh());
  onlineManager.setOnline(true);
  queryClient.clear();
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    server.requests.push(request.clone());
    if (server.offline) throw new TypeError('Network request failed');
    const response = await server.api.handle(request);
    if (server.hold?.method === request.method) await server.hold.until;
    if (server.loseNextAnswer) {
      server.loseNextAnswer = false;
      throw new TypeError('Network request failed');
    }
    return response;
  };
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

// What the phone says about its connection.
export const reportConnection = (isConnected: boolean) =>
  jest.requireMock('expo-network').report(isConnected);
