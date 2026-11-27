// SPDX-License-Identifier: GPL-2.0-only
// Favorites grouped by type. Port of the Favorites destination.
import {useFocusEffect, useNavigation} from '@amazon-devices/react-navigation__native';
import type {BaseItemKind} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useRef} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {queryItems} from '../../api/items';
import {ItemRow} from '../../components/ItemRow';
import {WithDrawer} from '../../components/NavDrawer';
import {ErrorMessage, Loading} from '../../components/Screen';
import {Text} from '../../components/Text';
import {plural, t} from '../../i18n';
import type {AppNav} from '../../navigation/types';
import {openItem} from '../../navigation/openItem';
import {useSession} from '../../state/session';
import {sizes} from '../../theme';
import {useAsync} from '../../util/useAsync';

const GROUPS: {type: BaseItemKind; title: () => string; shape: 'poster' | 'thumb'}[] = [
  {type: 'Movie', title: () => plural('movies', 2), shape: 'poster'},
  {type: 'Series', title: () => plural('tv_shows', 2), shape: 'poster'},
  {type: 'Episode', title: () => t('episodes'), shape: 'thumb'},
  {type: 'BoxSet', title: () => t('collections'), shape: 'poster'},
];

export function FavoritesScreen() {
  const navigation = useNavigation<AppNav>();
  const {api, user} = useSession();
  const {data, error, loading, reload} = useAsync(
    () =>
      Promise.all(
        GROUPS.map(g => queryItems(api, user.id, {isFavorite: true, includeItemTypes: [g.type], limit: 50})),
      ),
    [api, user.id],
  );
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
      } else {
        reload();
      }
    }, [reload]),
  );
  const firstNonEmpty = data?.findIndex(r => r.items.length > 0) ?? -1;
  return (
    <WithDrawer selected="favorites">
      <Text variant="title" style={styles.title}>
        {t('favorites')}
      </Text>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorMessage error={error} />
      ) : (
        <ScrollView style={styles.rows}>
          {data?.map((r, i) => (
            <ItemRow
              key={GROUPS[i].type}
              title={GROUPS[i].title()}
              items={r.items}
              shape={GROUPS[i].shape}
              preferredFocus={i === firstNonEmpty}
              onPress={item => openItem(navigation, item)}
            />
          ))}
          {firstNonEmpty === -1 && <Text>{t('no_results')}</Text>}
        </ScrollView>
      )}
    </WithDrawer>
  );
}

const styles = StyleSheet.create({
  title: {padding: sizes.screenPadding, paddingBottom: 8},
  rows: {flex: 1, paddingHorizontal: sizes.screenPadding - 8},
});
