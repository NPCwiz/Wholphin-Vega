// SPDX-License-Identifier: GPL-2.0-only
// Current server + user, like Wholphin's ServerRepository.
import type {Api} from '@jellyfin/sdk';
import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {createApi, initJellyfin} from '../api/client';
import {setLocale, deviceLocale} from '../i18n';
import {AppPreferences, DEFAULT_PREFERENCES, SavedServer, SavedUser, storage} from './storage';

export interface Session {
  server: SavedServer;
  user: SavedUser;
  api: Api;
}

interface SessionContextValue {
  ready: boolean;
  session: Session | null;
  preferences: AppPreferences;
  signIn: (server: SavedServer, user: SavedUser) => Promise<void>;
  switchUser: () => Promise<void>;
  signOut: () => Promise<void>;
  updatePreferences: (patch: Partial<AppPreferences>) => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({children}: {children: React.ReactNode}) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    (async () => {
      initJellyfin(await storage.deviceId());
      const prefs = await storage.preferences();
      setPreferences(prefs);
      setLocale(prefs.language ?? deviceLocale());
      const current = await storage.current();
      if (current) {
        const server = (await storage.servers()).find(s => s.id === current.serverId);
        const user = (await storage.users()).find(
          u => u.id === current.userId && u.serverId === current.serverId,
        );
        if (server && user) {
          setSession({server, user, api: createApi(server.url, user.accessToken)});
        }
      }
      setReady(true);
    })();
  }, []);

  const signIn = useCallback(async (server: SavedServer, user: SavedUser) => {
    await storage.saveServer(server);
    await storage.saveUser(user);
    await storage.setCurrent({serverId: server.id, userId: user.id});
    setSession({server, user, api: createApi(server.url, user.accessToken)});
  }, []);

  const switchUser = useCallback(async () => {
    await storage.setCurrent(null);
    setSession(null);
  }, []);

  const signOut = useCallback(async () => {
    if (session) {
      await storage.removeUser(session.server.id, session.user.id);
    }
    await storage.setCurrent(null);
    setSession(null);
  }, [session]);

  const updatePreferences = useCallback(
    async (patch: Partial<AppPreferences>) => {
      const next = {...preferences, ...patch};
      setPreferences(next);
      if (patch.language !== undefined) {
        setLocale(next.language ?? deviceLocale());
      }
      await storage.savePreferences(next);
    },
    [preferences],
  );

  const value = useMemo(
    () => ({ready, session, preferences, signIn, switchUser, signOut, updatePreferences}),
    [ready, session, preferences, signIn, switchUser, signOut, updatePreferences],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSessionContext outside SessionProvider');
  }
  return ctx;
}

/** The signed-in session. Only use on screens behind the login. */
export function useSession(): Session {
  const {session} = useSessionContext();
  if (!session) {
    throw new Error('No signed-in session');
  }
  return session;
}

export function usePreferences() {
  const {preferences, updatePreferences} = useSessionContext();
  return [preferences, updatePreferences] as const;
}
