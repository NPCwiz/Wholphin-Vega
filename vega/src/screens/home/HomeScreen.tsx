// SPDX-License-Identifier: GPL-2.0-only
// Placeholder until the home rows land (step 3).
import React from 'react';
import {Button} from '../../components/Button';
import {Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import {useSession, useSessionContext} from '../../state/session';

export function HomeScreen() {
  const {server, user} = useSession();
  const {switchUser} = useSessionContext();
  return (
    <Screen>
      <Text variant="title">{t('home')}</Text>
      <Text>
        {user.name} @ {server.name}
      </Text>
      <Button title={t('switch_user')} preferredFocus onPress={switchUser} />
    </Screen>
  );
}
