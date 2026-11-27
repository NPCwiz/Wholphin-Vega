// SPDX-License-Identifier: GPL-2.0-only
// Home page: Continue Watching, Next Up (or combined) and Recently Added per library.
// Port of ui/main/HomePage.kt + HomeViewModel.kt (default row layout).
import {useFocusEffect, useNavigation} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useRef, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  combineContinueAndNextUp,
  latestIn,
  nextUp,
  resumeItems,
  SUPPORTED_LIBRARY_TYPES,
  userViews,
} from '../../api/items';
import {Backdrop} from '../../components/Backdrop';
import {itemSubtitle, itemTitle} from '../../components/ItemCard';
import {ItemRow} from '../../components/ItemRow';
import {WithDrawer} from '../../components/NavDrawer';
import {ErrorMessage, Loading} from '../../components/Screen';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {AppNav} from '../../navigation/types';
import {openItem} from '../../navigation/openItem';
import {usePreferences, useSession} from '../../state/session';
import {sizes} from '../../theme';
import {useAsync} from '../../util/useAsync';

interface HomeRowData {
  key: string;
  title: string;
  items: BaseItemDto[];
  shape: 'poster' | 'thumb';
}

export function HomeScreen() {
  const navigation = useNavigation<AppNav>();
  const {api, user} = useSession();
  const [prefs] = usePreferences();
  const [focused, setFocused] = useState<BaseItemDto>();

  const {data: rows, error, loading, reload} = useAsync(async (): Promise<HomeRowData[]> => {
    const [resume, next, views] = await Promise.all([
      resumeItems(api, user.id),
      nextUp(api, user.id),
      userViews(api, user.id),
    ]);
    const out: HomeRowData[] = [];
    if (prefs.combineContinueNext) {
      out.push({
        key: 'continue',
        title: t('vega_continue_watching'),
        items: combineContinueAndNextUp(resume, next),
        shape: 'thumb',
      });
    } else {
      out.push({key: 'resume', title: t('vega_continue_watching'), items: resume, shape: 'thumb'});
      out.push({key: 'nextup', title: t('next_up'), items: next, shape: 'thumb'});
    }
    const libraries = views.filter(
      v => v.Id && v.CollectionType && SUPPORTED_LIBRARY_TYPES.has(v.CollectionType) && v.CollectionType !== 'boxsets',
    );
    const latest = await Promise.all(
      libraries.map(lib => latestIn(api, user.id, lib.Id!).catch(() => [] as BaseItemDto[])),
    );
    libraries.forEach((lib, i) =>
      out.push({
        key: `latest-${lib.Id}`,
        title: t('recently_added_in', lib.Name ?? ''),
        items: latest[i],
        shape: 'poster',
      }),
    );
    return out.filter(r => r.items.length > 0);
  }, [api, user.id, prefs.combineContinueNext]);

  // Refresh progress when coming back from the player, like Wholphin's onResume refresh.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
      } else {
        reload();
      }
    }, [reload]),
  );

  const onPress = useCallback((item: BaseItemDto) => openItem(navigation, item), [navigation]);

  return (
    <WithDrawer selected="home">
      <Backdrop item={focused} />
      <View style={styles.hero}>
        {focused && (
          <>
            <Text variant="title" numberOfLines={1}>
              {itemTitle(focused)}
            </Text>
            {itemSubtitle(focused) && <Text dim>{itemSubtitle(focused)}</Text>}
            <Text numberOfLines={3} style={styles.overview}>
              {focused.Overview ?? ''}
            </Text>
          </>
        )}
      </View>
      {loading && !rows ? (
        <Loading />
      ) : error ? (
        <ErrorMessage error={error} />
      ) : (
        <ScrollView style={styles.rows}>
          {(rows ?? []).map((row, i) => (
            <ItemRow
              key={row.key}
              title={row.title}
              items={row.items}
              shape={row.shape}
              onPress={onPress}
              onFocusItem={setFocused}
              preferredFocus={i === 0}
            />
          ))}
          {rows?.length === 0 && <Text>{t('no_results')}</Text>}
        </ScrollView>
      )}
    </WithDrawer>
  );
}

const styles = StyleSheet.create({
  hero: {height: 260, paddingHorizontal: sizes.screenPadding, paddingTop: 40, width: '60%'},
  overview: {marginTop: 12},
  rows: {flex: 1, paddingHorizontal: sizes.screenPadding - 8},
});
