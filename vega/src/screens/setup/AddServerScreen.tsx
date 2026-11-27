// SPDX-License-Identifier: GPL-2.0-only
// Port of ui/setup/SwitchServerContent.kt (add server by address).
import {useNavigation} from '@amazon-devices/react-navigation__native';
import React, {useState} from 'react';
import {StyleSheet} from 'react-native';
import {findServer} from '../../api/client';
import {Button} from '../../components/Button';
import {Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {TextField} from '../../components/TextField';
import {t} from '../../i18n';
import type {SetupNav} from '../../navigation/types';
import {storage} from '../../state/storage';
import {useColors} from '../../theme';

export function AddServerScreen() {
  const navigation = useNavigation<SetupNav>();
  const colors = useColors();
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    if (!address.trim()) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const server = await findServer(address);
      await storage.saveServer({id: server.id, name: server.name, url: server.url});
      navigation.replace('Login', {serverId: server.id, serverName: server.name, url: server.url});
    } catch {
      setError(t('vega_server_not_found'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text variant="title" style={styles.title}>
        {t('add_server')}
      </Text>
      <TextField
        preferredFocus
        value={address}
        onChangeText={setAddress}
        placeholder={t('enter_server_url')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onSubmitEditing={connect}
      />
      <Button
        title={busy ? t('vega_connecting') : t('vega_connect')}
        disabled={busy}
        onPress={connect}
        style={styles.button}
      />
      {error && <Text style={{color: colors.error}}>{error}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {marginBottom: 32},
  button: {alignSelf: 'flex-start'},
});
