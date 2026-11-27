// SPDX-License-Identifier: GPL-2.0-only
// Left navigation drawer that expands while focused. Port of ui/nav/NavDrawer.kt.
import {useNavigation} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useRef, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {SUPPORTED_LIBRARY_TYPES, userViews} from '../api/items';
import {t} from '../i18n';
import type {AppNav} from '../navigation/types';
import {useSession} from '../state/session';
import {sizes, useColors} from '../theme';
import {useAsync} from '../util/useAsync';
import {Focusable} from './Focusable';
import {Text} from './Text';

export type DrawerKey = 'search' | 'home' | 'favorites' | 'settings' | string;

const ICONS: Record<string, string> = {
  search: '⌕',
  home: '⌂',
  favorites: '♥',
  settings: '⚙',
  movies: '▶',
  tvshows: '▣',
  boxsets: '▤',
  default: '▦',
};

function DrawerItem({
  icon,
  label,
  expanded,
  selected,
  onPress,
  onFocus,
  onBlur,
}: {
  icon: string;
  label: string;
  expanded: boolean;
  selected: boolean;
  onPress: () => void;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const colors = useColors();
  return (
    <Focusable
      scale={false}
      outline={false}
      onPress={onPress}
      onFocus={onFocus}
      onBlur={onBlur}
      style={styles.item}
      focusedStyle={{backgroundColor: colors.primary}}>
      {focused => (
        <View style={styles.itemInner}>
          <Text
            style={[
              styles.icon,
              {color: focused ? colors.onPrimary : selected ? colors.primary : colors.onSurface},
            ]}>
            {icon}
          </Text>
          {expanded && (
            <Text numberOfLines={1} style={{color: focused ? colors.onPrimary : colors.onSurface}}>
              {label}
            </Text>
          )}
        </View>
      )}
    </Focusable>
  );
}

export function NavDrawer({selected}: {selected: DrawerKey}) {
  const navigation = useNavigation<AppNav>();
  const {api, user} = useSession();
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {data: views} = useAsync(() => userViews(api, user.id), [api, user.id]);

  const onFocus = useCallback(() => {
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
    }
    setExpanded(true);
  }, []);
  // Focus moving between drawer items blurs then focuses; wait before collapsing.
  const onBlur = useCallback(() => {
    blurTimer.current = setTimeout(() => setExpanded(false), 50);
  }, []);

  const libraries = (views ?? []).filter(
    (v: BaseItemDto) => !v.CollectionType || SUPPORTED_LIBRARY_TYPES.has(v.CollectionType),
  );

  const common = {expanded, onFocus, onBlur};
  return (
    <View
      style={[
        styles.drawer,
        {
          width: expanded ? sizes.drawerExpanded : sizes.drawerCollapsed,
          backgroundColor: expanded ? colors.surfaceContainer : 'transparent',
        },
      ]}>
      <ScrollView contentContainerStyle={styles.content}>
        <DrawerItem
          {...common}
          icon={ICONS.search}
          label={t('search')}
          selected={selected === 'search'}
          onPress={() => navigation.navigate('Search')}
        />
        <DrawerItem
          {...common}
          icon={ICONS.home}
          label={t('home')}
          selected={selected === 'home'}
          onPress={() => navigation.navigate('Home')}
        />
        <DrawerItem
          {...common}
          icon={ICONS.favorites}
          label={t('favorites')}
          selected={selected === 'favorites'}
          onPress={() => navigation.navigate('Favorites')}
        />
        {libraries.map(lib => (
          <DrawerItem
            key={lib.Id}
            {...common}
            icon={ICONS[lib.CollectionType ?? 'default'] ?? ICONS.default}
            label={lib.Name ?? ''}
            selected={selected === lib.Id}
            onPress={() =>
              navigation.push('Library', {
                parentId: lib.Id!,
                name: lib.Name ?? '',
                collectionType: lib.CollectionType,
              })
            }
          />
        ))}
        <DrawerItem
          {...common}
          icon={ICONS.settings}
          label={t('settings')}
          selected={selected === 'settings'}
          onPress={() => navigation.navigate('Settings')}
        />
      </ScrollView>
    </View>
  );
}

/** Screen layout with the drawer on the left. */
export function WithDrawer({selected, children}: {selected: DrawerKey; children: React.ReactNode}) {
  const colors = useColors();
  return (
    <View style={[styles.shell, {backgroundColor: colors.background}]}>
      <View style={styles.main}>{children}</View>
      <View style={styles.overlay}>
        <NavDrawer selected={selected} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {flex: 1, paddingLeft: sizes.drawerCollapsed},
  overlay: {position: 'absolute', top: 0, bottom: 0, left: 0, zIndex: 10},
  drawer: {flex: 1, paddingVertical: 32},
  content: {flexGrow: 1, justifyContent: 'center'},
  main: {flex: 1},
  item: {marginHorizontal: 12, marginVertical: 4, borderRadius: 24, paddingVertical: 10},
  itemInner: {flexDirection: 'row', alignItems: 'center'},
  icon: {width: 56, textAlign: 'center', fontSize: 28},
});
