// SPDX-License-Identifier: GPL-2.0-only
// Details for a movie, episode, video or series. Port of ui/detail/* (MovieDetails,
// EpisodeDetails, SeriesOverview).
import {useFocusEffect, useNavigation, useRoute} from '@amazon-devices/react-navigation__native';
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useRef} from 'react';
import {Image, ScrollView, StyleSheet, View} from 'react-native';
import {logoUrl} from '../../api/images';
import {getItem, nextUpForSeries, seasons, setFavorite, setPlayed, similar} from '../../api/items';
import {Backdrop} from '../../components/Backdrop';
import {Button} from '../../components/Button';
import {itemSubtitle, itemTitle} from '../../components/ItemCard';
import {ItemRow} from '../../components/ItemRow';
import {ErrorMessage, Loading, Screen} from '../../components/Screen';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {AppNav, AppRoute} from '../../navigation/types';
import {openItem} from '../../navigation/openItem';
import {useSession} from '../../state/session';
import {sizes} from '../../theme';
import {endsAt, formatRuntime, ticksToSeconds} from '../../util/time';
import {useAsync} from '../../util/useAsync';

function metaLine(item: BaseItemDto): string {
  const parts: string[] = [];
  if (item.ProductionYear) {
    parts.push(String(item.ProductionYear));
  }
  const runtime = formatRuntime(item.RunTimeTicks);
  if (runtime) {
    parts.push(runtime);
  }
  if (item.OfficialRating) {
    parts.push(item.OfficialRating);
  }
  if (item.CommunityRating) {
    parts.push(`★ ${item.CommunityRating.toFixed(1)}`);
  }
  if (item.RunTimeTicks && item.Type !== 'Series') {
    const remaining = ticksToSeconds(item.RunTimeTicks - (item.UserData?.PlaybackPositionTicks ?? 0));
    parts.push(t('ends_at', endsAt(remaining)));
  }
  return parts.join('  ·  ');
}

export function ItemScreen() {
  const navigation = useNavigation<AppNav>();
  const {params} = useRoute<AppRoute<'Item'>>();
  const {api, user, server} = useSession();

  const {data, error, loading, reload} = useAsync(async () => {
    const item = await getItem(api, user.id, params.itemId);
    const isSeries = item.Type === 'Series';
    const [seasonList, next, more] = await Promise.all([
      isSeries ? seasons(api, user.id, item.Id!) : Promise.resolve([]),
      isSeries
        ? nextUpForSeries(api, user.id, item.Id!)
        : Promise.resolve<BaseItemDto | undefined>(undefined),
      similar(api, user.id, item.Id!).catch(() => []),
    ]);
    return {item, seasonList, next, more};
  }, [api, user.id, params.itemId]);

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

  if (loading && !data) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (error || !data) {
    return (
      <Screen>
        <ErrorMessage error={error} />
      </Screen>
    );
  }
  const {item, seasonList, next, more} = data;
  const logo = logoUrl(server.url, item);
  const position = item.UserData?.PlaybackPositionTicks ?? 0;
  const isSeries = item.Type === 'Series';
  const favorite = !!item.UserData?.IsFavorite;
  const played = !!item.UserData?.Played;

  const play = (target: BaseItemDto, start?: number) =>
    navigation.push('Player', {itemId: target.Id!, startPositionTicks: start});

  return (
    <Screen padded={false}>
      <Backdrop item={item} />
      <ScrollView contentContainerStyle={styles.content}>
        {logo ? (
          <Image source={{uri: logo}} style={styles.logo} resizeMode="contain" />
        ) : (
          <Text variant="title">{itemTitle(item)}</Text>
        )}
        {item.Type === 'Episode' && <Text variant="heading">{itemSubtitle(item)}</Text>}
        <Text dim style={styles.meta}>
          {metaLine(item)}
        </Text>
        {!!item.Genres?.length && <Text dim>{item.Genres.join(', ')}</Text>}
        {item.Taglines?.[0] && <Text style={styles.tagline}>{item.Taglines[0]}</Text>}
        <Text style={styles.overview} numberOfLines={6}>
          {item.Overview ?? ''}
        </Text>

        <View style={styles.buttons}>
          {isSeries ? (
            next && (
              <Button
                preferredFocus
                title={`${t('play')} ${itemSubtitle(next) ?? ''}`}
                onPress={() => play(next, next.UserData?.PlaybackPositionTicks ?? undefined)}
              />
            )
          ) : position > 0 ? (
            <>
              <Button preferredFocus title={t('resume')} onPress={() => play(item, position)} />
              <Button title={t('restart')} onPress={() => play(item, 0)} />
            </>
          ) : (
            <Button preferredFocus title={t('play')} onPress={() => play(item, 0)} />
          )}
          <Button
            preferredFocus={isSeries && !next}
            title={played ? t('mark_unwatched') : t('mark_watched')}
            onPress={() => setPlayed(api, user.id, item.Id!, !played).then(reload)}
          />
          <Button
            title={favorite ? t('remove_favorite') : t('add_favorite')}
            onPress={() => setFavorite(api, user.id, item.Id!, !favorite).then(reload)}
          />
          {item.Type === 'Episode' && item.SeriesId && (
            <Button
              title={item.SeriesName ?? ''}
              onPress={() => navigation.push('Item', {itemId: item.SeriesId!})}
            />
          )}
        </View>

        {isSeries && (
          <ItemRow
            title={t('vega_seasons')}
            items={seasonList}
            shape="poster"
            onPress={s => openItem(navigation, s)}
          />
        )}
        {!!item.People?.length && (
          <View style={styles.people}>
            <Text variant="heading">{t('cast_and_crew')}</Text>
            <Text dim numberOfLines={2}>
              {item.People.slice(0, 12)
                .map(p => (p.Role ? `${p.Name} (${p.Role})` : p.Name))
                .join(', ')}
            </Text>
          </View>
        )}
        <ItemRow
          title={t('more_like_this')}
          items={more}
          shape="poster"
          onPress={i => openItem(navigation, i)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {padding: sizes.screenPadding, paddingTop: 64},
  logo: {width: 500, height: 160, marginBottom: 12},
  meta: {marginTop: 8, marginBottom: 4},
  tagline: {marginTop: 12, fontStyle: 'italic'},
  overview: {marginTop: 12, marginBottom: 24, width: '60%'},
  buttons: {flexDirection: 'row', flexWrap: 'wrap', marginBottom: 32},
  people: {marginBottom: 32, width: '70%'},
});
