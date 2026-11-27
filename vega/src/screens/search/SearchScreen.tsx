// SPDX-License-Identifier: GPL-2.0-only
// Search with results grouped by type. Port of ui/search/*.
import {useNavigation} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto, BaseItemKind} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {queryItems} from '../../api/items';
import {ItemRow} from '../../components/ItemRow';
import {WithDrawer} from '../../components/NavDrawer';
import {Loading} from '../../components/Screen';
import {Text} from '../../components/Text';
import {TextField} from '../../components/TextField';
import {plural, t} from '../../i18n';
import type {AppNav} from '../../navigation/types';
import {openItem} from '../../navigation/openItem';
import {useSession} from '../../state/session';
import {sizes} from '../../theme';

const DEBOUNCE_MS = 400;

const GROUPS: {type: BaseItemKind; title: () => string; shape: 'poster' | 'thumb'}[] = [
  {type: 'Movie', title: () => plural('movies', 2), shape: 'poster'},
  {type: 'Series', title: () => plural('tv_shows', 2), shape: 'poster'},
  {type: 'Episode', title: () => t('episodes'), shape: 'thumb'},
  {type: 'BoxSet', title: () => t('collections'), shape: 'poster'},
];

export function SearchScreen() {
  const navigation = useNavigation<AppNav>();
  const {api, user} = useSession();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BaseItemDto[][] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults(null);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await Promise.all(
          GROUPS.map(g =>
            queryItems(api, user.id, {searchTerm: term, includeItemTypes: [g.type], limit: 24, sortBy: ['SortName']}),
          ),
        );
        if (active) {
          setResults(res.map(r => r.items));
        }
      } finally {
        if (active) {
          setBusy(false);
        }
      }
    }, DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, api, user.id]);

  const empty = results && results.every(r => r.length === 0);
  return (
    <WithDrawer selected="search">
      <View style={styles.header}>
        <TextField
          preferredFocus
          value={query}
          onChangeText={setQuery}
          placeholder={t('search')}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>
      {busy && !results ? (
        <Loading />
      ) : (
        <ScrollView style={styles.results}>
          {results?.map((items, i) => (
            <ItemRow
              key={GROUPS[i].type}
              title={GROUPS[i].title()}
              items={items}
              shape={GROUPS[i].shape}
              onPress={item => openItem(navigation, item)}
            />
          ))}
          {empty && <Text>{t('no_results')}</Text>}
        </ScrollView>
      )}
    </WithDrawer>
  );
}

const styles = StyleSheet.create({
  header: {padding: sizes.screenPadding, paddingBottom: 0},
  results: {flex: 1, paddingHorizontal: sizes.screenPadding - 8},
});
