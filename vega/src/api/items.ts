// SPDX-License-Identifier: GPL-2.0-only
// Library queries used by the home page, browsing and details.
// Follows Wholphin's services/HomeDataService.kt and LatestNextUpService.kt.
import type {Api} from '@jellyfin/sdk';
import type {
  BaseItemDto,
  BaseItemKind,
  ItemFields,
  ItemSortBy,
  SortOrder,
} from '@jellyfin/sdk/lib/generated-client/models';
import {getLibraryApi} from '@jellyfin/sdk/lib/utils/api/library-api';
import {getShowApi} from '@jellyfin/sdk/lib/utils/api/show-api';
import {getUserDataApi} from '@jellyfin/sdk/lib/utils/api/user-data-api';
import {getUserViewApi} from '@jellyfin/sdk/lib/utils/api/user-view-api';

export const CARD_FIELDS: ItemFields[] = [
  'PrimaryImageAspectRatio',
  'Overview',
  'ChildCount',
  'MediaSourceCount',
];

export const DETAIL_FIELDS: ItemFields[] = [
  ...CARD_FIELDS,
  'Genres',
  'People',
  'Studios',
  'Taglines',
  'MediaSources',
  'MediaStreams',
  'Chapters',
  'Trickplay',
  'ProviderIds',
];

/** Collection types the app can browse today. */
export const SUPPORTED_LIBRARY_TYPES = new Set(['movies', 'tvshows', 'homevideos', 'boxsets', 'mixed', 'musicvideos']);

export async function userViews(api: Api, userId: string): Promise<BaseItemDto[]> {
  const {data} = await getUserViewApi(api).getUserViews({userId});
  return data.Items ?? [];
}

export async function resumeItems(api: Api, userId: string, limit = 20): Promise<BaseItemDto[]> {
  const {data} = await getLibraryApi(api).getResumeItems({
    userId,
    limit,
    fields: CARD_FIELDS,
    mediaTypes: ['Video'],
    enableUserData: true,
    imageTypeLimit: 1,
    enableImageTypes: ['Primary', 'Thumb', 'Backdrop'],
  });
  return data.Items ?? [];
}

export async function nextUp(api: Api, userId: string, limit = 20): Promise<BaseItemDto[]> {
  const {data} = await getShowApi(api).getNextUp({
    userId,
    limit,
    fields: CARD_FIELDS,
    enableUserData: true,
    enableResumable: false,
    imageTypeLimit: 1,
    enableImageTypes: ['Primary', 'Thumb', 'Backdrop'],
  });
  return data.Items ?? [];
}

/** The episode to play next for one series, including a partly watched one. */
export async function nextUpForSeries(api: Api, userId: string, seriesId: string) {
  const {data} = await getShowApi(api).getNextUp({
    userId,
    seriesId,
    limit: 1,
    enableResumable: true,
    fields: CARD_FIELDS,
    enableUserData: true,
  });
  return data.Items?.[0];
}

export async function latestIn(api: Api, userId: string, parentId: string, limit = 20) {
  const {data} = await getLibraryApi(api).getLatestMedia({
    userId,
    parentId,
    limit,
    fields: CARD_FIELDS,
    enableUserData: true,
    imageTypeLimit: 1,
    groupItems: true,
  });
  return data;
}

/**
 * Wholphin's "combine Continue Watching & Next Up": in-progress items first, then
 * next-up episodes for series that don't already have an in-progress episode.
 */
export function combineContinueAndNextUp(resume: BaseItemDto[], next: BaseItemDto[]) {
  const seriesInResume = new Set(resume.map(i => i.SeriesId).filter(Boolean));
  const ids = new Set(resume.map(i => i.Id));
  return [
    ...resume,
    ...next.filter(i => !ids.has(i.Id) && !(i.SeriesId && seriesInResume.has(i.SeriesId))),
  ];
}

export interface ItemQuery {
  parentId?: string;
  includeItemTypes?: BaseItemKind[];
  sortBy?: ItemSortBy[];
  sortOrder?: SortOrder[];
  searchTerm?: string;
  isFavorite?: boolean;
  recursive?: boolean;
  startIndex?: number;
  limit?: number;
}

export async function queryItems(api: Api, userId: string, q: ItemQuery) {
  const {data} = await getLibraryApi(api).getItems({
    userId,
    parentId: q.parentId,
    includeItemTypes: q.includeItemTypes,
    sortBy: q.sortBy ?? ['SortName'],
    sortOrder: q.sortOrder ?? ['Ascending'],
    searchTerm: q.searchTerm,
    isFavorite: q.isFavorite,
    recursive: q.recursive ?? true,
    startIndex: q.startIndex ?? 0,
    limit: q.limit ?? 60,
    fields: CARD_FIELDS,
    enableUserData: true,
    imageTypeLimit: 1,
    enableTotalRecordCount: true,
  });
  return {items: data.Items ?? [], total: data.TotalRecordCount ?? 0};
}

/** Default item types to list for a library, like Wholphin's collection pages. */
export function itemTypesFor(collectionType?: string | null): BaseItemKind[] | undefined {
  switch (collectionType) {
    case 'movies':
      return ['Movie'];
    case 'tvshows':
      return ['Series'];
    case 'boxsets':
      return ['BoxSet'];
    case 'musicvideos':
      return ['MusicVideo'];
    case 'homevideos':
      return ['Video', 'Photo'];
    default:
      return undefined;
  }
}

export async function getItem(api: Api, userId: string, itemId: string): Promise<BaseItemDto> {
  const {data} = await getLibraryApi(api).getItem({itemId, userId});
  return data;
}

export async function seasons(api: Api, userId: string, seriesId: string) {
  const {data} = await getShowApi(api).getSeasons({
    seriesId,
    userId,
    fields: CARD_FIELDS,
    enableUserData: true,
  });
  return data.Items ?? [];
}

export async function episodes(api: Api, userId: string, seriesId: string, seasonId?: string) {
  const {data} = await getShowApi(api).getEpisodes({
    seriesId,
    seasonId,
    userId,
    fields: [...CARD_FIELDS, 'MediaSources'],
    enableUserData: true,
  });
  return data.Items ?? [];
}

export async function similar(api: Api, userId: string, itemId: string) {
  const {data} = await getLibraryApi(api).getSimilarItems({itemId, userId, limit: 20, fields: CARD_FIELDS});
  return data.Items ?? [];
}

export async function setFavorite(api: Api, userId: string, itemId: string, favorite: boolean) {
  const ud = getUserDataApi(api);
  const {data} = favorite
    ? await ud.markFavoriteItem({itemId, userId})
    : await ud.unmarkFavoriteItem({itemId, userId});
  return data;
}

export async function setPlayed(api: Api, userId: string, itemId: string, played: boolean) {
  const ud = getUserDataApi(api);
  const {data} = played
    ? await ud.markPlayedItem({itemId, userId})
    : await ud.markUnplayedItem({itemId, userId});
  return data;
}

/** The episode after this one in its series, if any. */
export async function nextEpisode(api: Api, userId: string, episode: BaseItemDto) {
  if (episode.Type !== 'Episode' || !episode.SeriesId || !episode.Id) {
    return undefined;
  }
  const {data} = await getShowApi(api).getEpisodes({
    seriesId: episode.SeriesId,
    userId,
    startItemId: episode.Id,
    limit: 2,
    fields: CARD_FIELDS,
    enableUserData: true,
  });
  const items = data.Items ?? [];
  return items[0]?.Id === episode.Id ? items[1] : undefined;
}
