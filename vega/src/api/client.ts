// SPDX-License-Identifier: GPL-2.0-only
// Jellyfin client setup. Mirrors Wholphin's AppModule clientInfo/deviceInfo.
import {Api, Jellyfin} from '@jellyfin/sdk';
import {getAuthenticationApi} from '@jellyfin/sdk/lib/utils/api/authentication-api';
import {getSystemApi} from '@jellyfin/sdk/lib/utils/api/system-api';
import {getUserApi} from '@jellyfin/sdk/lib/utils/api/user-api';
import type {AuthenticationResult, UserDto} from '@jellyfin/sdk/lib/generated-client/models';
import {APP_VERSION} from '../util/version';

let jellyfin: Jellyfin | null = null;

export function initJellyfin(deviceId: string): Jellyfin {
  jellyfin = new Jellyfin({
    clientInfo: {name: 'Wholphin Vega', version: APP_VERSION},
    deviceInfo: {name: 'Fire TV (Vega)', id: deviceId},
  });
  return jellyfin;
}

export function getJellyfin(): Jellyfin {
  if (!jellyfin) {
    throw new Error('Jellyfin client not initialized');
  }
  return jellyfin;
}

export function createApi(url: string, accessToken?: string): Api {
  return getJellyfin().createApi(url, accessToken);
}

/** Adds a scheme and strips trailing slashes, the way users type addresses on a remote. */
export function normalizeServerInput(input: string): string {
  let s = input.trim();
  if (!/^https?:\/\//i.test(s)) {
    s = `http://${s}`;
  }
  return s.replace(/\/+$/, '');
}

export interface ServerInfo {
  id: string;
  name: string;
  url: string;
  version?: string | null;
}

/**
 * Finds a reachable Jellyfin server from what the user typed. Tries the SDK's
 * candidate list (http/https, default ports), then falls back to the literal URL.
 */
export async function findServer(input: string): Promise<ServerInfo> {
  const jf = getJellyfin();
  try {
    const candidates = await jf.discovery.getRecommendedServerCandidates(input);
    const best = jf.discovery.findBestServer(candidates);
    if (best?.systemInfo?.Id) {
      return {
        id: best.systemInfo.Id,
        name: best.systemInfo.ServerName ?? best.address,
        url: best.address.replace(/\/+$/, ''),
        version: best.systemInfo.Version,
      };
    }
  } catch {
    // fall through to the direct check
  }
  const url = normalizeServerInput(input);
  const {data} = await getSystemApi(createApi(url)).getPublicSystemInfo();
  if (!data.Id) {
    throw new Error('Not a Jellyfin server');
  }
  return {id: data.Id, name: data.ServerName ?? url, url, version: data.Version};
}

export async function publicUsers(url: string): Promise<UserDto[]> {
  const {data} = await getUserApi(createApi(url)).getPublicUsers();
  return data;
}

export async function loginWithPassword(
  url: string,
  username: string,
  password: string,
): Promise<AuthenticationResult> {
  const {data} = await getAuthenticationApi(createApi(url)).authenticateUserByName({
    authenticateUserByName: {Username: username, Pw: password},
  });
  return data;
}

export interface QuickConnectSession {
  code: string;
  secret: string;
}

export async function startQuickConnect(url: string): Promise<QuickConnectSession> {
  const {data} = await getAuthenticationApi(createApi(url)).initiateQuickConnect();
  if (!data.Code || !data.Secret) {
    throw new Error('Quick Connect is not enabled on this server');
  }
  return {code: data.Code, secret: data.Secret};
}

/** Returns the auth result once the code was approved on another device, otherwise null. */
export async function pollQuickConnect(
  url: string,
  secret: string,
): Promise<AuthenticationResult | null> {
  const auth = getAuthenticationApi(createApi(url));
  const {data} = await auth.getQuickConnectState({secret});
  if (!data.Authenticated) {
    return null;
  }
  const result = await auth.authenticateWithQuickConnect({quickConnectDto: {Secret: secret}});
  return result.data;
}
