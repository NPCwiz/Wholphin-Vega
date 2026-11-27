// SPDX-License-Identifier: GPL-2.0-only
// Poster / thumb card with watched and progress indicators. Port of ui/cards/*.
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {memo} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {posterUrl, thumbUrl} from '../api/images';
import {t} from '../i18n';
import {useSession, usePreferences} from '../state/session';
import {sizes, useColors} from '../theme';
import {Focusable} from './Focusable';
import {Text} from './Text';

export type CardShape = 'poster' | 'thumb';

export function itemSubtitle(item: BaseItemDto): string | undefined {
  if (item.Type === 'Episode') {
    const se =
      item.ParentIndexNumber != null && item.IndexNumber != null
        ? t('season_episode_number', item.ParentIndexNumber, item.IndexNumber)
        : undefined;
    return [se, item.Name].filter(Boolean).join(' · ');
  }
  return item.ProductionYear ? String(item.ProductionYear) : undefined;
}

export function itemTitle(item: BaseItemDto): string {
  return item.Type === 'Episode' && item.SeriesName ? item.SeriesName : item.Name ?? '';
}

export const ItemCard = memo(function ItemCard({
  item,
  shape = 'poster',
  onPress,
  onFocus,
  preferredFocus,
}: {
  item: BaseItemDto;
  shape?: CardShape;
  onPress: (item: BaseItemDto) => void;
  onFocus?: (item: BaseItemDto) => void;
  preferredFocus?: boolean;
}) {
  const {server} = useSession();
  const [prefs] = usePreferences();
  const colors = useColors();
  const width = shape === 'poster' ? sizes.posterWidth : sizes.thumbWidth;
  const height = shape === 'poster' ? sizes.posterHeight : sizes.thumbHeight;
  const uri =
    shape === 'poster' ? posterUrl(server.url, item, height * 2) : thumbUrl(server.url, item, height * 2);
  const progress = item.UserData?.PlayedPercentage ?? 0;
  const played = item.UserData?.Played;
  const unplayed = item.UserData?.UnplayedItemCount;

  return (
    <View style={[styles.wrapper, {width}]}>
      <Focusable
        preferredFocus={preferredFocus}
        onPress={() => onPress(item)}
        onFocus={() => onFocus?.(item)}
        style={[styles.card, {width, height, backgroundColor: colors.surfaceVariant}]}>
        {uri ? (
          <Image source={{uri}} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Text variant="small" numberOfLines={3}>
              {item.Name}
            </Text>
          </View>
        )}
        {played && (
          <View style={[styles.badge, {backgroundColor: colors.primary}]}>
            <Text variant="small" style={{color: colors.onPrimary}}>
              ✓
            </Text>
          </View>
        )}
        {!played && !!unplayed && (
          <View style={[styles.badge, {backgroundColor: colors.primary}]}>
            <Text variant="small" style={{color: colors.onPrimary}}>
              {unplayed}
            </Text>
          </View>
        )}
        {progress > 0 && !played && (
          <View style={styles.progressTrack}>
            <View style={[styles.progress, {width: `${progress}%`, backgroundColor: colors.primary}]} />
          </View>
        )}
      </Focusable>
      {prefs.showTitles && (
        <View style={styles.labels}>
          <Text variant="small" numberOfLines={1}>
            {itemTitle(item)}
          </Text>
          {itemSubtitle(item) && (
            <Text variant="small" dim numberOfLines={1}>
              {itemSubtitle(item)}
            </Text>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {marginRight: sizes.rowGap},
  card: {overflow: 'hidden'},
  image: {width: '100%', height: '100%', borderRadius: sizes.radius - 2},
  placeholder: {flex: 1, padding: 12, justifyContent: 'center'},
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  progressTrack: {position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, backgroundColor: '#0008'},
  progress: {height: 6},
  labels: {marginTop: 8},
});
