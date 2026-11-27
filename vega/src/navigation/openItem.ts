// SPDX-License-Identifier: GPL-2.0-only
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import type {AppNav} from './types';

/** Where selecting a card goes, like Wholphin's Destination mapping. */
export function openItem(navigation: AppNav, item: BaseItemDto) {
  if (!item.Id) {
    return;
  }
  switch (item.Type) {
    case 'CollectionFolder':
    case 'Folder':
    case 'BoxSet':
    case 'UserView':
      navigation.push('Library', {parentId: item.Id, name: item.Name ?? '', collectionType: item.CollectionType});
      return;
    case 'Season':
      if (item.SeriesId) {
        navigation.push('Season', {seriesId: item.SeriesId, seasonId: item.Id, name: item.Name ?? ''});
        return;
      }
      break;
  }
  navigation.push('Item', {itemId: item.Id});
}
