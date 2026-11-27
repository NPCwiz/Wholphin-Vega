// SPDX-License-Identifier: GPL-2.0-only
// Saved servers and their signed-in users. Port of ui/setup/ServerList.kt + UserList.kt.
import {useFocusEffect, useNavigation} from '@amazon-devices/react-navigation__native';
import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Button} from '../../components/Button';
import {Focusable} from '../../components/Focusable';
import {Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {SetupNav} from '../../navigation/types';
import {useSessionContext} from '../../state/session';
import {SavedServer, SavedUser, storage} from '../../state/storage';
import {sizes, useColors} from '../../theme';

export function ServerListScreen() {
  const navigation = useNavigation<SetupNav>();
  const {signIn} = useSessionContext();
  const colors = useColors();
  const [servers, setServers] = useState<SavedServer[]>([]);
  const [users, setUsers] = useState<SavedUser[]>([]);

  useFocusEffect(
    useCallback(() => {
      storage.servers().then(setServers);
      storage.users().then(setUsers);
    }, []),
  );

  return (
    <Screen>
      <Text variant="title" style={styles.title}>
        {t('app_name')}
      </Text>
      <ScrollView>
        {servers.map((server, si) => (
          <View key={server.id} style={styles.server}>
            <Text variant="heading">{server.name}</Text>
            <Text dim>{server.url}</Text>
            <View style={styles.users}>
              {users
                .filter(u => u.serverId === server.id)
                .map((user, ui) => (
                  <Focusable
                    key={user.id}
                    preferredFocus={si === 0 && ui === 0}
                    style={[styles.user, {backgroundColor: colors.surfaceVariant}]}
                    onPress={() => signIn(server, user)}>
                    <Text>{user.name}</Text>
                  </Focusable>
                ))}
              <Button
                title={t('add_user')}
                onPress={() =>
                  navigation.navigate('Login', {
                    serverId: server.id,
                    serverName: server.name,
                    url: server.url,
                  })
                }
              />
              <Button
                title={t('vega_remove_server')}
                onPress={async () => {
                  await storage.removeServer(server.id);
                  setServers(await storage.servers());
                }}
              />
            </View>
          </View>
        ))}
        <Button
          title={t('add_server')}
          preferredFocus={servers.length === 0}
          onPress={() => navigation.navigate('AddServer')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {marginBottom: 32},
  server: {marginBottom: 32},
  users: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 12},
  user: {
    paddingHorizontal: 28,
    paddingVertical: 20,
    marginRight: 16,
    marginBottom: 12,
    borderRadius: sizes.radius,
  },
});
