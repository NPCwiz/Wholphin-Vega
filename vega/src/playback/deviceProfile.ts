// SPDX-License-Identifier: GPL-2.0-only
// Jellyfin device profile for the Vega W3C media player in URL mode.
// Same role as Wholphin's services/DeviceProfileService.kt, which probes ExoPlayer/MPV.
// The Vega player plays MP4 and MKV files directly ("URL mode"); adaptive HLS/DASH
// would need an MSE player (Shaka), which this port avoids (see PORTING.md), so the
// fallback is a progressive transcode/remux over plain HTTP.
import type {DeviceProfile} from '@jellyfin/sdk/lib/generated-client/models';

export const VIDEO_CODECS = ['h264', 'hevc', 'vp9', 'av1'];
export const AUDIO_CODECS = ['aac', 'mp3', 'ac3', 'eac3', 'flac', 'opus', 'vorbis'];
/** Text formats the server can deliver as WebVTT side files. */
export const TEXT_SUBTITLES = ['vtt', 'webvtt', 'srt', 'subrip', 'ass', 'ssa', 'mov_text', 'ttml'];

export function buildDeviceProfile(maxBitrate: number): DeviceProfile {
  const videoCodec = VIDEO_CODECS.join(',');
  const audioCodec = AUDIO_CODECS.join(',');
  return {
    Name: 'Wholphin Vega',
    MaxStreamingBitrate: maxBitrate,
    MaxStaticBitrate: maxBitrate,
    MusicStreamingTranscodingBitrate: 384_000,
    DirectPlayProfiles: [
      {Container: 'mp4,m4v,mov', Type: 'Video', VideoCodec: 'h264,hevc,av1', AudioCodec: audioCodec},
      {Container: 'mkv,webm', Type: 'Video', VideoCodec: videoCodec, AudioCodec: audioCodec},
      {Container: 'mp3,aac,m4a,flac,ogg,opus', Type: 'Audio'},
    ],
    TranscodingProfiles: [
      {
        Container: 'mkv',
        Type: 'Video',
        VideoCodec: 'h264,hevc',
        AudioCodec: 'aac,ac3,eac3',
        Protocol: 'http',
        Context: 'Streaming',
        CopyTimestamps: false,
        MaxAudioChannels: '6',
      },
      {Container: 'mp3', Type: 'Audio', AudioCodec: 'mp3', Protocol: 'http', Context: 'Streaming'},
    ],
    ContainerProfiles: [],
    CodecProfiles: [
      {
        Type: 'Video',
        Codec: 'h264',
        Conditions: [
          {Condition: 'LessThanEqual', Property: 'VideoLevel', Value: '52', IsRequired: false},
          {Condition: 'LessThanEqual', Property: 'VideoBitDepth', Value: '8', IsRequired: false},
        ],
      },
    ],
    SubtitleProfiles: [
      ...TEXT_SUBTITLES.map(Format => ({Format, Method: 'External' as const})),
      {Format: 'pgssub', Method: 'Encode'},
      {Format: 'dvdsub', Method: 'Encode'},
      {Format: 'dvbsub', Method: 'Encode'},
    ],
  };
}
