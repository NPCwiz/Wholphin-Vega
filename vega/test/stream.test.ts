// SPDX-License-Identifier: GPL-2.0-only
import type {PlaybackInfoResponse} from '@jellyfin/sdk/lib/generated-client/models';
import {choosePlayable, subtitleNeedsReload} from '../src/playback/stream';
import {buildDeviceProfile} from '../src/playback/deviceProfile';
import {clampPosition, resumePosition, seekMultiplier} from '../src/playback/seek';

const base = 'http://jf.local:8096';

const streams = [
  {Index: 0, Type: 'Video', Codec: 'h264'},
  {Index: 1, Type: 'Audio', Codec: 'eac3', Language: 'eng', DisplayTitle: 'English EAC3 5.1'},
  {Index: 2, Type: 'Audio', Codec: 'aac', Language: 'jpn'},
  {Index: 3, Type: 'Subtitle', Codec: 'subrip', Language: 'eng', DeliveryMethod: 'External', DeliveryUrl: '/Videos/abc/src/Subtitles/3/0/Stream.vtt'},
  {Index: 4, Type: 'Subtitle', Codec: 'PGSSUB', Language: 'eng', DeliveryMethod: 'Encode'},
] as const;

function info(overrides: object): PlaybackInfoResponse {
  return {
    PlaySessionId: 'sess1',
    MediaSources: [
      {Id: 'src', ETag: 'etag1', DefaultAudioStreamIndex: 1, DefaultSubtitleStreamIndex: -1, MediaStreams: [...streams], ...overrides},
    ],
  } as PlaybackInfoResponse;
}

describe('choosePlayable', () => {
  it('direct plays with a static stream URL and no offset', () => {
    const p = choosePlayable(base, 'tok', 'abc', info({SupportsDirectPlay: true}), {startTicks: 5e8});
    expect(p.playMethod).toBe('DirectPlay');
    expect(p.url).toBe(
      'http://jf.local:8096/Videos/abc/stream?static=true&mediaSourceId=src&playSessionId=sess1&tag=etag1&api_key=tok',
    );
    expect(p.offsetTicks).toBe(0);
    expect(p.audioStreamIndex).toBe(1);
    expect(p.subtitleStreamIndex).toBeUndefined();
  });

  it('uses the transcoding URL and keeps the start offset', () => {
    const p = choosePlayable(
      base,
      'tok',
      'abc',
      info({SupportsDirectPlay: false, SupportsDirectStream: false, TranscodingUrl: '/videos/abc/stream.mkv?ApiKey=tok&StartTimeTicks=500000000'}),
      {startTicks: 5e8},
    );
    expect(p.playMethod).toBe('Transcode');
    expect(p.url).toBe('http://jf.local:8096/videos/abc/stream.mkv?ApiKey=tok&StartTimeTicks=500000000');
    expect(p.offsetTicks).toBe(5e8);
  });

  it('builds subtitle tracks with absolute URLs', () => {
    const p = choosePlayable(base, 'tok', 'abc', info({SupportsDirectPlay: true}), {startTicks: 0});
    expect(p.subtitles[0]).toMatchObject({
      index: 3,
      external: true,
      url: 'http://jf.local:8096/Videos/abc/src/Subtitles/3/0/Stream.vtt?api_key=tok',
    });
    expect(p.subtitles[1]).toMatchObject({index: 4, external: false, url: undefined});
    expect(subtitleNeedsReload(p, 3)).toBe(false);
    expect(subtitleNeedsReload(p, 4)).toBe(true);
    expect(subtitleNeedsReload(p, -1)).toBe(false);
  });

  it('reports server errors', () => {
    expect(() => choosePlayable(base, 't', 'a', {ErrorCode: 'NotAllowed'} as PlaybackInfoResponse, {startTicks: 0})).toThrow(
      'NotAllowed',
    );
  });
});

describe('device profile', () => {
  it('direct plays mkv and transcodes progressively over http', () => {
    const profile = buildDeviceProfile(20_000_000);
    expect(profile.MaxStreamingBitrate).toBe(20_000_000);
    expect(profile.DirectPlayProfiles?.some(p => p.Container?.includes('mkv'))).toBe(true);
    expect(profile.TranscodingProfiles?.[0]).toMatchObject({Protocol: 'http', Container: 'mkv'});
  });
});

describe('seeking', () => {
  it('accelerates while held', () => {
    expect(seekMultiplier(0)).toBe(1);
    expect(seekMultiplier(5)).toBe(2);
    expect(seekMultiplier(25)).toBe(8);
  });
  it('clamps and applies skip back on resume', () => {
    expect(clampPosition(-5, 100)).toBe(0);
    expect(clampPosition(200, 100)).toBe(99);
    expect(resumePosition(60, 5)).toBe(55);
    expect(resumePosition(3, 5)).toBe(0);
    expect(resumePosition(0, 5)).toBe(0);
  });
});
