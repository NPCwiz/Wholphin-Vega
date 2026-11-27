// SPDX-License-Identifier: GPL-2.0-only
// Library grid with sorting and paging. Port of ui/detail/collection + ItemGrid.
import {useNavigation, useRoute} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto, ItemSortBy} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {itemTypesFor, queryItems} from '../../api/items';
import {Button} from '../../components/Button';
import {ItemCard} from '../../components/ItemCard';
import {WithDrawer} from '../../components/NavDrawer';
import {ErrorMessage, Loading} from '../../components/Screen';
import {Text} from '../../components/Text';
import {StringKey, t} from '../../i18n';
import type {AppNav, AppRoute} from '../../navigation/types';
import {openItem} from '../../navigation/openItem';
import {useSession} from '../../state/session';
import {sizes} from '../../theme';

const PAGE = 60;
const COLUMNS = 7;

export const SORTS: {key: ItemSortBy; label: StringKey; descending: boolean}[] = [
  {key: 'SortName', label: 'sort_by_name', descending: false},
  {key: 'DateCreated', label: 'sort_by_date_added', descending: true},
  {key: 'PremiereDate', label: 'sort_by_date_released', descending: true},
  {key: 'DatePlayed', label: 'sort_by_date_played', descending: true},
  {key: 'Random', label: 'sort_by_random', descending: false},
];

export function LibraryScreen() {
  const navigation = useNavigation<AppNav>();
  const {params} = useRoute<AppRoute<'Library'>>();
  const {api, user} = useSession();
  const [sortIndex, setSortIndex] = useState(0);
  const [items, setItems] = useState<BaseItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const loadingMore = useRef(false);
  const sort = SORTS[sortIndex];
  // BoxSets and folders list their direct children; libraries list recursively by type.
  const isLibrary = !!params.collectionType && params.collectionType !== 'boxsets';

  const load = useCallback(
    async (startIndex: number) => {
      const res = await queryItems(api, user.id, {
        parentId: params.parentId,
        includeItemTypes: isLibrary ? itemTypesFor(params.collectionType) : undefined,
        recursive: isLibrary,
        sortBy: [sort.key, 'SortName'],
        sortOrder: [sort.descending ? 'Descending' : 'Ascending'],
        startIndex,
        limit: PAGE,
      });
      setTotal(res.total);
      setItems(prev => (startIndex === 0 ? res.items : [...prev, ...res.items]));
    },
    [api, user.id, params.parentId, params.collectionType, isLibrary, sort],
  );

  useEffect(() => {
    setLoading(true);
    setError(undefined);
    load(0)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [load]);

  const loadMore = () => {
    if (loadingMore.current || items.length >= total) {
      return;
    }
    loadingMore.current = true;
    load(items.length)
      .catch(() => undefined)
      .finally(() => {
        loadingMore.current = false;
      });
  };

  return (
    <WithDrawer selected={params.parentId}>
      <View style={styles.header}>
        <Text variant="title" style={styles.title}>
          {params.name}
        </Text>
        <Button
          title={`${t('sort')}: ${t(sort.label)}`}
          onPress={() => setSortIndex(i => (i + 1) % SORTS.length)}
        />
        <Text dim>{total > 0 ? String(total) : ''}</Text>
      </View>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorMessage error={error} />
      ) : (
        <FlatList
          data={items}
          numColumns={COLUMNS}
          keyExtractor={(i, idx) => i.Id ?? String(idx)}
          renderItem={({item, index}) => (
            <View style={styles.cell}>
              <ItemCard
                item={item}
                shape="poster"
                preferredFocus={index === 0}
                onPress={it => openItem(navigation, it)}
              />
            </View>
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          contentContainerStyle={styles.grid}
          ListEmptyComponent={<Text>{t('no_results')}</Text>}
        />
      )}
    </WithDrawer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: sizes.screenPadding,
    paddingTop: 32,
    paddingBottom: 8,
  },
  title: {marginRight: 32},
  grid: {paddingHorizontal: sizes.screenPadding - 8, paddingBottom: 48},
  cell: {paddingVertical: 16, paddingLeft: 8},
});
