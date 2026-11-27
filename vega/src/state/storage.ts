// SPDX-License-Identifier: GPL-2.0-only
// Persistent app state. Replaces Wholphin's Room tables (servers, users) and DataStore prefs.
import AsyncStorage from '@amazon-devices/react-native-async-storage__async-storage';

export interface SavedServer {
  id: string;
  name: string;
  url: string;
}

export interface SavedUser {
  id: string;
  serverId: string;
  name: string;
  accessToken: string;
  primaryImageTag?: string | null;
}

export interface AppPreferences {
  theme: string;
  combineContinueNext: boolean;
  skipForwardSeconds: number;
  skipBackSeconds: number;
  skipBackOnResumeSeconds: number;
  autoPlayNext: boolean;
  autoPlayNextDelaySeconds: number;
  maxBitrate: number;
  showTitles: boolean;
  language?: string;
}

/** Defaults match Wholphin's AppPreference.kt. */
export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'purple',
  combineContinueNext: false,
  skipForwardSeconds: 30,
  skipBackSeconds: 10,
  skipBackOnResumeSeconds: 0,
  autoPlayNext: true,
  autoPlayNextDelaySeconds: 15,
  maxBitrate: 100_000_000,
  showTitles: true,
};

const KEYS = {
  deviceId: 'wholphin.deviceId',
  servers: 'wholphin.servers',
  users: 'wholphin.users',
  current: 'wholphin.current',
  prefs: 'wholphin.prefs',
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

function randomId(): string {
  const hex = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 32; i++) {
    s += hex[Math.floor(Math.random() * 16)];
  }
  return s;
}

export const storage = {
  async deviceId(): Promise<string> {
    const existing = await AsyncStorage.getItem(KEYS.deviceId);
    if (existing) {
      return existing;
    }
    const id = randomId();
    await AsyncStorage.setItem(KEYS.deviceId, id);
    return id;
  },
  servers: () => readJson<SavedServer[]>(KEYS.servers, []),
  async saveServer(server: SavedServer) {
    const servers = (await storage.servers()).filter(s => s.id !== server.id);
    await writeJson(KEYS.servers, [...servers, server]);
  },
  async removeServer(serverId: string) {
    await writeJson(KEYS.servers, (await storage.servers()).filter(s => s.id !== serverId));
    await writeJson(KEYS.users, (await storage.users()).filter(u => u.serverId !== serverId));
  },
  users: () => readJson<SavedUser[]>(KEYS.users, []),
  async saveUser(user: SavedUser) {
    const users = (await storage.users()).filter(
      u => !(u.id === user.id && u.serverId === user.serverId),
    );
    await writeJson(KEYS.users, [...users, user]);
  },
  async removeUser(serverId: string, userId: string) {
    await writeJson(
      KEYS.users,
      (await storage.users()).filter(u => !(u.id === userId && u.serverId === serverId)),
    );
  },
  current: () => readJson<{serverId: string; userId: string} | null>(KEYS.current, null),
  setCurrent: (value: {serverId: string; userId: string} | null) => writeJson(KEYS.current, value),
  async preferences(): Promise<AppPreferences> {
    return {...DEFAULT_PREFERENCES, ...(await readJson<Partial<AppPreferences>>(KEYS.prefs, {}))};
  },
  savePreferences: (prefs: AppPreferences) => writeJson(KEYS.prefs, prefs),
};
