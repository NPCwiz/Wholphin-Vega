// SPDX-License-Identifier: GPL-2.0-only
// Episodes of a season. Port of ui/detail/series/* episode list.
import {useFocusEffect, useNavigation, useRoute} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useRef, useState} from 'react';
import {FlatList, Image, StyleSheet, View} from 'react-native';
import {thumbUrl} from '../../api/images';
import {episodes} from '../../api/items';
import {Backdrop} from '../../components/Backdrop';
import {Focusable} from '../../components/Focusable';
import {ErrorMessage, Loading, Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {AppNav, AppRoute} from '../../navigation/types';
import {useSession} from '../../state/session';
import {sizes, useColors} from '../../theme';
import {formatRuntime} from '../../util/time';
import {useAsync} from '../../util/useAsync';

export function SeasonScreen() {
  const navigation = useNavigation<AppNav>();
  const {params} = useRoute<AppRoute<'Season'>>();
  const {api, user, server} = useSession();
  const colors = useColors();
  const [focused, setFocused] = useState<BaseItemDto>();
  const {data, error, loading, reload} = useAsync(
    () => episodes(api, user.id, params.seriesId, params.seasonId),
    [api, user.id, params.seriesId, params.seasonId],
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

  // Start on the first unwatched episode, like Wholphin.
  const startIndex = Math.max(0, (data ?? []).findIndex(e => !e.UserData?.Played));

  return (
    <Screen padded={false}>
      <Backdrop item={focused ?? data?.[0]} />
      <View style={styles.header}>
        <Text variant="title">{params.name}</Text>
        {focused && (
          <Text numberOfLines={3} style={styles.overview}>
            {focused.Overview ?? ''}
          </Text>
        )}
      </View>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorMessage error={error} />
      ) : (
        <FlatList
          data={data}
          initialScrollIndex={startIndex}
          getItemLayout={(_, index) => ({length: 156, offset: 156 * index, index})}
          keyExtractor={(e, i) => e.Id ?? String(i)}
          contentContainerStyle={styles.list}
          renderItem={({item, index}) => {
            const uri = thumbUrl(server.url, item, 240);
            const progress = item.UserData?.PlayedPercentage ?? 0;
            return (
              <Focusable
                scale={false}
                preferredFocus={index === startIndex}
                onFocus={() => setFocused(item)}
                onPress={() => navigation.push('Item', {itemId: item.Id!})}
                style={styles.episode}
                focusedStyle={{backgroundColor: colors.surfaceContainerHigh}}>
                <View style={[styles.thumb, {backgroundColor: colors.surfaceVariant}]}>
                  {uri && <Image source={{uri}} style={styles.image} />}
                  {progress > 0 && !item.UserData?.Played && (
                    <View style={[styles.progress, {width: `${progress}%`, backgroundColor: colors.primary}]} />
                  )}
                </View>
                <View style={styles.text}>
                  <Text numberOfLines={1}>
                    {item.IndexNumber != null ? `${t('episode_number_short', item.IndexNumber)}  ` : ''}
                    {item.Name}
                    {item.UserData?.Played ? '  ✓' : ''}
                  </Text>
                  <Text dim variant="small">
                    {formatRuntime(item.RunTimeTicks) ?? ''}
                  </Text>
                </View>
              </Focusable>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {padding: sizes.screenPadding, paddingBottom: 16, height: 240, width: '65%'},
  overview: {marginTop: 12},
  list: {paddingHorizontal: sizes.screenPadding, paddingBottom: 48},
  episode: {flexDirection: 'row', alignItems: 'center', padding: 8, height: 148, marginBottom: 8, width: 1100},
  thumb: {width: 224, height: 126, borderRadius: sizes.radius, overflow: 'hidden'},
  image: {width: '100%', height: '100%'},
  progress: {position: 'absolute', bottom: 0, left: 0, height: 6},
  text: {marginLeft: 24, flex: 1},
});
