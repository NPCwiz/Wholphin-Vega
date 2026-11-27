// SPDX-License-Identifier: GPL-2.0-only
// Playback start/progress/stop reports, like Wholphin's PlaybackLifecycleObserver.
import type {Api} from '@jellyfin/sdk';
import {getSessionApi} from '@jellyfin/sdk/lib/utils/api/session-api';
import type {PlayableStream} from './stream';

export const PROGRESS_INTERVAL_MS = 10_000;

export interface PlaybackSnapshot {
  positionTicks: number;
  isPaused: boolean;
}

function common(itemId: string, stream: PlayableStream, snap: PlaybackSnapshot) {
  return {
    ItemId: itemId,
    MediaSourceId: stream.mediaSource.Id,
    PlaySessionId: stream.playSessionId,
    PositionTicks: Math.round(snap.positionTicks),
    AudioStreamIndex: stream.audioStreamIndex,
    SubtitleStreamIndex: stream.subtitleStreamIndex ?? -1,
    IsPaused: snap.isPaused,
    PlayMethod: stream.playMethod,
    CanSeek: true,
  };
}

export async function reportStart(api: Api, itemId: string, stream: PlayableStream, snap: PlaybackSnapshot) {
  await getSessionApi(api).reportPlaybackStart({playbackStartInfo: common(itemId, stream, snap)});
}

export async function reportProgress(api: Api, itemId: string, stream: PlayableStream, snap: PlaybackSnapshot) {
  await getSessionApi(api).reportPlaybackProgress({playbackProgressInfo: common(itemId, stream, snap)});
}

export async function reportStopped(api: Api, itemId: string, stream: PlayableStream, positionTicks: number) {
  await getSessionApi(api).reportPlaybackStopped({
    playbackStopInfo: {
      ItemId: itemId,
      MediaSourceId: stream.mediaSource.Id,
      PlaySessionId: stream.playSessionId,
      PositionTicks: Math.round(positionTicks),
    },
  });
}
