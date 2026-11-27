// SPDX-License-Identifier: GPL-2.0-only
// Image URLs, following Wholphin's services/ImageUrlService.kt fallbacks.
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';

export type ImageKind = 'Primary' | 'Thumb' | 'Backdrop' | 'Logo';

function url(base: string, itemId: string, type: string, tag: string, height: number) {
  return `${base}/Items/${itemId}/Images/${type}?tag=${encodeURIComponent(tag)}&fillHeight=${height}&quality=90`;
}

/** Poster (2:3) image. Episodes fall back to their series poster. */
export function posterUrl(base: string, item: BaseItemDto, height = 400): string | undefined {
  const tag = item.ImageTags?.Primary;
  if (tag && item.Id && item.Type !== 'Episode') {
    return url(base, item.Id, 'Primary', tag, height);
  }
  if (item.SeriesId && item.SeriesPrimaryImageTag) {
    return url(base, item.SeriesId, 'Primary', item.SeriesPrimaryImageTag, height);
  }
  if (tag && item.Id) {
    return url(base, item.Id, 'Primary', tag, height);
  }
  return undefined;
}

/** Landscape (16:9) image: episode still, thumb, then backdrop, then parent images. */
export function thumbUrl(base: string, item: BaseItemDto, height = 300): string | undefined {
  if (item.Type === 'Episode' && item.Id && item.ImageTags?.Primary) {
    return url(base, item.Id, 'Primary', item.ImageTags.Primary, height);
  }
  if (item.Id && item.ImageTags?.Thumb) {
    return url(base, item.Id, 'Thumb', item.ImageTags.Thumb, height);
  }
  if (item.ParentThumbItemId && item.ParentThumbImageTag) {
    return url(base, item.ParentThumbItemId, 'Thumb', item.ParentThumbImageTag, height);
  }
  if (item.Id && item.BackdropImageTags?.length) {
    return `${url(base, item.Id, 'Backdrop', item.BackdropImageTags[0], height)}&imageIndex=0`;
  }
  if (item.ParentBackdropItemId && item.ParentBackdropImageTags?.length) {
    return url(base, item.ParentBackdropItemId, 'Backdrop', item.ParentBackdropImageTags[0], height);
  }
  if (item.Id && item.ImageTags?.Primary) {
    return url(base, item.Id, 'Primary', item.ImageTags.Primary, height);
  }
  return undefined;
}

export function backdropUrl(base: string, item: BaseItemDto, height = 1080): string | undefined {
  if (item.Id && item.BackdropImageTags?.length) {
    return url(base, item.Id, 'Backdrop', item.BackdropImageTags[0], height);
  }
  if (item.ParentBackdropItemId && item.ParentBackdropImageTags?.length) {
    return url(base, item.ParentBackdropItemId, 'Backdrop', item.ParentBackdropImageTags[0], height);
  }
  return undefined;
}

export function logoUrl(base: string, item: BaseItemDto, height = 200): string | undefined {
  if (item.Id && item.ImageTags?.Logo) {
    return url(base, item.Id, 'Logo', item.ImageTags.Logo, height);
  }
  if (item.ParentLogoItemId && item.ParentLogoImageTag) {
    return url(base, item.ParentLogoItemId, 'Logo', item.ParentLogoImageTag, height);
  }
  return undefined;
}
