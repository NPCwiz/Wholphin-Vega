// SPDX-License-Identifier: GPL-2.0-only
// Port of ui/setup/SwitchUserContent.kt: pick a public user, password login, or Quick Connect.
import {useRoute} from '@amazon-devices/react-navigation__native';
import type {AuthenticationResult, UserDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useEffect, useRef, useState} from 'react';
import {TextInput} from '@amazon-devices/react-native-kepler';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  loginWithPassword,
  pollQuickConnect,
  publicUsers,
  QuickConnectSession,
  startQuickConnect,
} from '../../api/client';
import {Button} from '../../components/Button';
import {Focusable} from '../../components/Focusable';
import {Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {TextField} from '../../components/TextField';
import {t} from '../../i18n';
import type {SetupRoute} from '../../navigation/types';
import {useSessionContext} from '../../state/session';
import {sizes, useColors} from '../../theme';

const QUICK_CONNECT_POLL_MS = 3000;

export function LoginScreen() {
  const {params} = useRoute<SetupRoute<'Login'>>();
  const {signIn} = useSessionContext();
  const colors = useColors();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [quickConnect, setQuickConnect] = useState<QuickConnectSession | null>(null);
  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    publicUsers(params.url).then(setUsers).catch(() => setUsers([]));
  }, [params.url]);

  const finish = async (result: AuthenticationResult) => {
    if (!result.AccessToken || !result.User?.Id) {
      throw new Error('Missing token');
    }
    await signIn(
      {id: params.serverId, name: params.serverName, url: params.url},
      {
        id: result.User.Id,
        serverId: params.serverId,
        name: result.User.Name ?? username,
        accessToken: result.AccessToken,
        primaryImageTag: result.User.PrimaryImageTag,
      },
    );
  };

  const login = async () => {
    setBusy(true);
    setError(null);
    try {
      await finish(await loginWithPassword(params.url, username, password));
    } catch {
      setError(t('vega_login_failed'));
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!quickConnect) {
      return;
    }
    let active = true;
    const timer = setInterval(async () => {
      try {
        const result = await pollQuickConnect(params.url, quickConnect.secret);
        if (result && active) {
          active = false;
          clearInterval(timer);
          await finish(result);
        }
      } catch (e) {
        setError(String(e));
      }
    }, QUICK_CONNECT_POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickConnect, params.url]);

  const beginQuickConnect = async () => {
    setError(null);
    try {
      setQuickConnect(await startQuickConnect(params.url));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Screen>
      <ScrollView>
        <Text variant="title">{params.serverName}</Text>
        <Text dim style={styles.subtitle}>
          {params.url}
        </Text>
        {users.length > 0 && (
          <View style={styles.users}>
            {users.map((u, i) => (
              <Focusable
                key={u.Id}
                preferredFocus={i === 0}
                style={[styles.user, {backgroundColor: colors.surfaceVariant}]}
                onPress={() => {
                  setUsername(u.Name ?? '');
                  if (!u.HasPassword) {
                    setBusy(true);
                    loginWithPassword(params.url, u.Name ?? '', '')
                      .then(finish)
                      .catch(() => {
                        setError(t('vega_login_failed'));
                        setBusy(false);
                      });
                  } else {
                    passwordRef.current?.focus();
                  }
                }}>
                <Text>{u.Name}</Text>
              </Focusable>
            ))}
          </View>
        )}
        <TextField
          value={username}
          onChangeText={setUsername}
          placeholder={t('username')}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          value={password}
          onChangeText={setPassword}
          placeholder={t('password')}
          secureTextEntry
          onSubmitEditing={login}
        />
        <View style={styles.row}>
          <Button
            title={t('login')}
            preferredFocus={users.length === 0}
            onPress={login}
            disabled={busy || !username}
          />
          <Button title={t('quick_connect')} onPress={beginQuickConnect} />
        </View>
        {quickConnect && (
          <View style={styles.quickConnect}>
            <Text>{t('vega_quick_connect_instructions')}</Text>
            <Text variant="title" style={[styles.code, {color: colors.primary}]}>
              {quickConnect.code}
            </Text>
          </View>
        )}
        {error && <Text style={{color: colors.error}}>{error}</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {marginBottom: 24},
  users: {flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24},
  user: {
    paddingHorizontal: 28,
    paddingVertical: 20,
    marginRight: 16,
    marginBottom: 12,
    borderRadius: sizes.radius,
  },
  row: {flexDirection: 'row'},
  quickConnect: {marginTop: 24},
  code: {fontSize: 64, letterSpacing: 12, marginTop: 12},
});
