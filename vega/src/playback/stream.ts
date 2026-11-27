// SPDX-License-Identifier: GPL-2.0-only
// Picks how to play an item and builds the URLs and reports. Logic follows
// Wholphin's ui/playback/PlaybackViewModel.kt and services/StreamChoiceService.kt.
import type {Api} from '@jellyfin/sdk';
import type {
  MediaSourceInfo,
  MediaStream,
  PlaybackInfoResponse,
  PlayMethod,
} from '@jellyfin/sdk/lib/generated-client/models';
import {getMediaInfoApi} from '@jellyfin/sdk/lib/utils/api/media-info-api';
import {buildDeviceProfile} from './deviceProfile';

export interface StreamRequest {
  itemId: string;
  userId: string;
  startTicks: number;
  maxBitrate: number;
  audioStreamIndex?: number;
  subtitleStreamIndex?: number;
  mediaSourceId?: string;
  /** Skip direct play, e.g. to pick a non-default audio track the player can't switch to. */
  noDirectPlay?: boolean;
}

export interface SubtitleTrack {
  index: number;
  label: string;
  language?: string;
  /** Absolute URL of a WebVTT file for external delivery; undefined when burned in. */
  url?: string;
  external: boolean;
}

export interface PlayableStream {
  url: string;
  playMethod: PlayMethod;
  playSessionId?: string;
  mediaSource: MediaSourceInfo;
  /** Position the stream starts at. Transcodes start at the requested position, so
   * the player's currentTime 0 equals this offset. Direct play starts at 0. */
  offsetTicks: number;
  audioStreams: MediaStream[];
  subtitleStreams: MediaStream[];
  audioStreamIndex?: number;
  subtitleStreamIndex?: number;
  subtitles: SubtitleTrack[];
}

export function streamLabel(s: MediaStream): string {
  return s.DisplayTitle ?? [s.Language, s.Codec?.toUpperCase()].filter(Boolean).join(' ') ?? String(s.Index);
}

function withApiKey(url: string, token: string): string {
  if (/[?&]api_key=/i.test(url) || /[?&]ApiKey=/.test(url)) {
    return url;
  }
  return `${url}${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(token)}`;
}

/** Turns a PlaybackInfo response into something the player can open. Pure, for tests. */
export function choosePlayable(
  baseUrl: string,
  token: string,
  itemId: string,
  info: PlaybackInfoResponse,
  req: Pick<StreamRequest, 'startTicks' | 'audioStreamIndex' | 'subtitleStreamIndex'>,
): PlayableStream {
  const source = info.MediaSources?.[0];
  if (!source) {
    throw new Error(info.ErrorCode ? `Playback error: ${info.ErrorCode}` : 'No playable media source');
  }
  const streams = source.MediaStreams ?? [];
  const audioStreams = streams.filter(s => s.Type === 'Audio');
  const subtitleStreams = streams.filter(s => s.Type === 'Subtitle');
  const audioStreamIndex = req.audioStreamIndex ?? source.DefaultAudioStreamIndex ?? audioStreams[0]?.Index ?? undefined;
  const subtitleStreamIndex =
    req.subtitleStreamIndex ?? (source.DefaultSubtitleStreamIndex != null && source.DefaultSubtitleStreamIndex >= 0
      ? source.DefaultSubtitleStreamIndex
      : undefined);

  let url: string;
  let playMethod: PlayMethod;
  let offsetTicks = 0;
  if (source.SupportsDirectPlay && !source.TranscodingUrl) {
    // React Native's URLSearchParams is read-only, so build the query by hand.
    const params: Record<string, string | undefined> = {
      static: 'true',
      mediaSourceId: source.Id ?? itemId,
      playSessionId: info.PlaySessionId ?? undefined,
      tag: source.ETag ?? undefined,
    };
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
      .join('&');
    url = withApiKey(`${baseUrl}/Videos/${itemId}/stream?${query}`, token);
    playMethod = 'DirectPlay';
  } else if (source.TranscodingUrl) {
    url = withApiKey(`${baseUrl}${source.TranscodingUrl}`, token);
    playMethod = source.SupportsDirectStream ? 'DirectStream' : 'Transcode';
    offsetTicks = req.startTicks;
  } else {
    throw new Error('Server offered no way to play this item on this device');
  }

  const subtitles: SubtitleTrack[] = subtitleStreams.map(s => ({
    index: s.Index ?? -1,
    label: streamLabel(s),
    language: s.Language ?? undefined,
    external: s.DeliveryMethod === 'External',
    url:
      s.DeliveryMethod === 'External' && s.DeliveryUrl
        ? withApiKey(
            s.DeliveryUrl.startsWith('http') ? s.DeliveryUrl : `${baseUrl}${s.DeliveryUrl}`,
            token,
          )
        : undefined,
  }));

  return {
    url,
    playMethod,
    playSessionId: info.PlaySessionId ?? undefined,
    mediaSource: source,
    offsetTicks,
    audioStreams,
    subtitleStreams,
    audioStreamIndex,
    subtitleStreamIndex,
    subtitles,
  };
}

export async function requestStream(api: Api, req: StreamRequest): Promise<PlayableStream> {
  const {data} = await getMediaInfoApi(api).getPostedPlaybackInfo({
    itemId: req.itemId,
    playbackInfoDto: {
      UserId: req.userId,
      MaxStreamingBitrate: req.maxBitrate,
      StartTimeTicks: req.startTicks,
      AudioStreamIndex: req.audioStreamIndex,
      SubtitleStreamIndex: req.subtitleStreamIndex,
      MediaSourceId: req.mediaSourceId,
      DeviceProfile: buildDeviceProfile(req.maxBitrate),
      EnableDirectPlay: !req.noDirectPlay,
      EnableDirectStream: true,
      EnableTranscoding: true,
      AllowVideoStreamCopy: true,
      AllowAudioStreamCopy: true,
      AutoOpenLiveStream: true,
    },
  });
  return choosePlayable(api.basePath, api.accessToken, req.itemId, data, req);
}

/** Whether changing to this subtitle stream needs the server to re-encode (burn in). */
export function subtitleNeedsReload(stream: PlayableStream, index: number | undefined): boolean {
  if (index === undefined || index < 0) {
    // Turning subtitles off only needs a reload if they are burned in now.
    const current = stream.subtitles.find(s => s.index === stream.subtitleStreamIndex);
    return !!current && !current.external && stream.playMethod !== 'DirectPlay';
  }
  const target = stream.subtitles.find(s => s.index === index);
  return !target?.external;
}
