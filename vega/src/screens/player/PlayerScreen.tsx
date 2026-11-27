// SPDX-License-Identifier: GPL-2.0-only
// Video player. Port of ui/playback/PlaybackPage.kt + PlaybackViewModel.kt on the
// Vega W3C VideoPlayer. Player lifecycle follows Amazon's vega-video-sample (MIT-0).
import {BackHandler, HWEvent, useTVEventHandler} from '@amazon-devices/react-native-kepler';
import {useNavigation, useRoute} from '@amazon-devices/react-navigation__native';
import {
  KeplerCaptionsView,
  KeplerVideoSurfaceView,
  TextTrack,
  VideoPlayer,
} from '@amazon-devices/react-native-w3cmedia';
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {getItem, nextEpisode} from '../../api/items';
import {itemSubtitle, itemTitle} from '../../components/ItemCard';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {AppNav, AppRoute} from '../../navigation/types';
import {PROGRESS_INTERVAL_MS, reportProgress, reportStart, reportStopped} from '../../playback/reporter';
import {clampPosition, resumePosition, seekMultiplier} from '../../playback/seek';
import {PlayableStream, requestStream, StreamRequest, subtitleNeedsReload} from '../../playback/stream';
import {usePreferences, useSession} from '../../state/session';
import {useColors} from '../../theme';
import {secondsToTicks, ticksToSeconds} from '../../util/time';
import {Osd, TrackMenu} from './Osd';

const OSD_HIDE_MS = 5000;
const SEEK_APPLY_MS = 700;
const KEY_DOWN = 0;

function log(...args: unknown[]) {
  console.log('[Wholphin player]', ...args);
}
const redact = (url: string) => url.replace(/(ApiKey|api_key)=[^&]+/gi, '$1=***');

type Menu = null | 'audio' | 'subtitles';

export function PlayerScreen() {
  const navigation = useNavigation<AppNav>();
  const {params} = useRoute<AppRoute<'Player'>>();
  const {api, user} = useSession();
  const [prefs] = usePreferences();
  const colors = useColors();

  const video = useRef<VideoPlayer | null>(null);
  const surfaceHandle = useRef<string | null>(null);
  const captionHandle = useRef<string | null>(null);
  const textTracks = useRef(new Map<number, TextTrack>());
  const streamRef = useRef<PlayableStream | null>(null);
  const pendingStartSeconds = useRef(0);
  const seekTarget = useRef<number | null>(null);
  const seekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seekRepeat = useRef(0);
  const osdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exiting = useRef(false);

  const [itemId, setItemId] = useState(params.itemId);
  const [item, setItem] = useState<BaseItemDto>();
  const [stream, setStream] = useState<PlayableStream | null>(null);
  const [ready, setReady] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [paused, setPaused] = useState(false);
  const [position, setPosition] = useState(0); // seconds, absolute in the item
  const [duration, setDuration] = useState(0);
  const [osdVisible, setOsdVisible] = useState(true);
  const [menu, setMenu] = useState<Menu>(null);
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState<BaseItemDto>();
  const [countdown, setCountdown] = useState<number | null>(null);

  /** Absolute position in seconds: the player's time plus the transcode start offset. */
  const absolutePosition = useCallback(() => {
    const v = video.current;
    const offset = ticksToSeconds(streamRef.current?.offsetTicks ?? 0);
    return v ? offset + (v.currentTime || 0) : offset;
  }, []);

  const showOsd = useCallback(() => {
    setOsdVisible(true);
    if (osdTimer.current) {
      clearTimeout(osdTimer.current);
    }
    osdTimer.current = setTimeout(() => {
      if (!video.current?.paused) {
        setOsdVisible(false);
      }
    }, OSD_HIDE_MS);
  }, []);

  const destroyPlayer = useCallback(async () => {
    const v = video.current;
    video.current = null;
    textTracks.current.clear();
    if (!v) {
      return;
    }
    try {
      v.pause();
      if (surfaceHandle.current) {
        v.clearSurfaceHandle(surfaceHandle.current);
      }
      if (captionHandle.current) {
        v.clearCaptionViewHandle(captionHandle.current);
      }
      await v.deinitialize();
    } catch {
      // already torn down
    }
  }, []);

  const stopAndReport = useCallback(async () => {
    const s = streamRef.current;
    if (s) {
      const pos = secondsToTicks(absolutePosition());
      streamRef.current = null;
      await reportStopped(api, itemId, s, pos).catch(() => undefined);
    }
  }, [api, itemId, absolutePosition]);

  const attachSubtitles = useCallback((v: VideoPlayer, s: PlayableStream) => {
    textTracks.current.clear();
    for (const sub of s.subtitles) {
      if (sub.external && sub.url) {
        const track = v.addTextTrack('subtitles', sub.label, sub.language, sub.url, 'text/vtt');
        track.mode = sub.index === s.subtitleStreamIndex ? 'showing' : 'disabled';
        textTracks.current.set(sub.index, track);
      }
    }
  }, []);

  /** Opens a stream at an absolute position (seconds). */
  const open = useCallback(
    async (startSeconds: number, overrides: Partial<StreamRequest> = {}) => {
      setBuffering(true);
      setError(null);
      try {
        await stopAndReport();
        await destroyPlayer();
        const s = await requestStream(api, {
          itemId,
          userId: user.id,
          startTicks: secondsToTicks(startSeconds),
          maxBitrate: prefs.maxBitrate,
          audioStreamIndex: overrides.audioStreamIndex ?? streamRef.current?.audioStreamIndex,
          subtitleStreamIndex: overrides.subtitleStreamIndex,
          noDirectPlay: overrides.noDirectPlay,
        });
        streamRef.current = s;
        setStream(s);
        log('stream', s.playMethod, redact(s.url), 'container', s.mediaSource.Container, 'offset', s.offsetTicks);
        pendingStartSeconds.current = startSeconds - ticksToSeconds(s.offsetTicks);
        const v = new VideoPlayer();
        video.current = v;
        await v.initialize();
        v.autoplay = false;
        v.addEventListener('timeupdate', () => setPosition(absolutePosition()));
        v.addEventListener('durationchange', () => {
          const d = ticksToSeconds(s.mediaSource.RunTimeTicks) || v.duration;
          setDuration(d);
        });
        v.addEventListener('waiting', () => setBuffering(true));
        v.addEventListener('playing', () => {
          setBuffering(false);
          setPaused(false);
        });
        v.addEventListener('pause', () => setPaused(true));
        v.addEventListener('ended', () => onEndedRef.current());
        v.addEventListener('error', () => {
          const err = v.error;
          log('error', err?.code, err?.message);
          setError(`${t('vega_playback_error')}${err?.code ? ` (${err.code})` : ''}`);
        });
        ['loadstart', 'loadedmetadata', 'canplay', 'playing', 'waiting', 'stalled', 'ended'].forEach(type =>
          v.addEventListener(type, () => log('event', type, 'readyState', v.readyState, 'networkState', v.networkState)),
        );
        v.src = s.url;
        v.load();
        attachSubtitles(v, s);
        setDuration(ticksToSeconds(s.mediaSource.RunTimeTicks));
        setReady(true);
        // If the surface already exists (reloads), attach and start now.
        if (surfaceHandle.current) {
          v.setSurfaceHandle(surfaceHandle.current);
          if (captionHandle.current) {
            v.setCaptionViewHandle(captionHandle.current);
          }
          startPlayback();
        }
      } catch (e) {
        log('open failed', e instanceof Error ? e.message : String(e));
        setError(e instanceof Error ? e.message : t('vega_playback_error'));
        setBuffering(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api, itemId, user.id, prefs.maxBitrate],
  );

  const startPlayback = useCallback(async () => {
    const v = video.current;
    const s = streamRef.current;
    if (!v || !s) {
      return;
    }
    if (pendingStartSeconds.current > 1) {
      v.currentTime = pendingStartSeconds.current;
    }
    pendingStartSeconds.current = 0;
    try {
      await v.play();
      showOsd();
      reportStart(api, itemId, s, {positionTicks: secondsToTicks(absolutePosition()), isPaused: false}).catch(
        () => undefined,
      );
    } catch (e) {
      log('play() failed', e instanceof Error ? e.message : String(e));
      setError(t('vega_playback_error'));
    }
  }, [api, itemId, absolutePosition, showOsd]);

  // Load the item and start.
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setNext(undefined);
    setCountdown(null);
    (async () => {
      const it = await getItem(api, user.id, itemId).catch(() => undefined);
      if (cancelled) {
        return;
      }
      setItem(it);
      if (it) {
        nextEpisode(api, user.id, it).then(n => !cancelled && setNext(n)).catch(() => undefined);
      }
      const startTicks =
        itemId === params.itemId ? params.startPositionTicks ?? it?.UserData?.PlaybackPositionTicks ?? 0 : 0;
      await open(resumePosition(ticksToSeconds(startTicks), prefs.skipBackOnResumeSeconds));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  // Progress reports.
  useEffect(() => {
    const timer = setInterval(() => {
      const s = streamRef.current;
      if (s && video.current) {
        reportProgress(api, itemId, s, {
          positionTicks: secondsToTicks(absolutePosition()),
          isPaused: video.current.paused,
        }).catch(() => undefined);
      }
    }, PROGRESS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [api, itemId, absolutePosition]);

  // Tear down on leave.
  useEffect(
    () => () => {
      exiting.current = true;
      stopAndReport();
      destroyPlayer();
      [osdTimer, seekTimer].forEach(r => r.current && clearTimeout(r.current));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const playNext = useCallback(() => {
    if (next?.Id) {
      setCountdown(null);
      setItemId(next.Id);
    }
  }, [next]);

  const onEndedRef = useRef(() => {});
  onEndedRef.current = () => {
    if (next && prefs.autoPlayNext) {
      setCountdown(prefs.autoPlayNextDelaySeconds);
    } else {
      navigation.goBack();
    }
  };

  useEffect(() => {
    if (countdown === null) {
      return;
    }
    if (countdown <= 0) {
      playNext();
      return;
    }
    const timer = setTimeout(() => setCountdown(c => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [countdown, playNext]);

  const togglePause = useCallback(() => {
    const v = video.current;
    if (!v) {
      return;
    }
    if (v.paused) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
    showOsd();
  }, [showOsd]);

  /** Applies a pending D-pad seek. Direct play seeks in place; transcodes restart there. */
  const applySeek = useCallback(() => {
    const target = seekTarget.current;
    seekTarget.current = null;
    seekRepeat.current = 0;
    const s = streamRef.current;
    if (target === null || !s || !video.current) {
      return;
    }
    if (s.playMethod === 'DirectPlay') {
      video.current.currentTime = target;
    } else {
      open(target, {subtitleStreamIndex: s.subtitleStreamIndex});
    }
  }, [open]);

  const seekBy = useCallback(
    (direction: 1 | -1) => {
      const base = seekTarget.current ?? absolutePosition();
      const step = direction > 0 ? prefs.skipForwardSeconds : prefs.skipBackSeconds;
      const target = clampPosition(base + direction * step * seekMultiplier(seekRepeat.current), duration);
      seekRepeat.current += 1;
      seekTarget.current = target;
      setPosition(target);
      showOsd();
      if (seekTimer.current) {
        clearTimeout(seekTimer.current);
      }
      seekTimer.current = setTimeout(applySeek, SEEK_APPLY_MS);
    },
    [absolutePosition, applySeek, duration, prefs.skipBackSeconds, prefs.skipForwardSeconds, showOsd],
  );

  const chooseSubtitle = useCallback(
    (index: number) => {
      const s = streamRef.current;
      setMenu(null);
      if (!s) {
        return;
      }
      if (subtitleNeedsReload(s, index)) {
        open(absolutePosition(), {subtitleStreamIndex: index});
        return;
      }
      textTracks.current.forEach((track, i) => {
        track.mode = i === index ? 'showing' : 'disabled';
      });
      const updated = {...s, subtitleStreamIndex: index >= 0 ? index : undefined};
      streamRef.current = updated;
      setStream(updated);
    },
    [open, absolutePosition],
  );

  const chooseAudio = useCallback(
    (index: number) => {
      setMenu(null);
      const s = streamRef.current;
      if (!s || index === s.audioStreamIndex) {
        return;
      }
      // The Vega player can't reliably switch tracks inside a file, so ask the server
      // to remux with the chosen track.
      open(absolutePosition(), {
        audioStreamIndex: index,
        subtitleStreamIndex: s.subtitleStreamIndex,
        noDirectPlay: index !== s.mediaSource.DefaultAudioStreamIndex,
      });
    },
    [open, absolutePosition],
  );

  const exit = useCallback(() => {
    navigation.goBack();
    return true;
  }, [navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menu) {
        setMenu(null);
        return true;
      }
      if (countdown !== null) {
        setCountdown(null);
        return exit();
      }
      if (osdVisible && !video.current?.paused) {
        setOsdVisible(false);
        return true;
      }
      return exit();
    });
    return () => sub.remove();
  }, [menu, osdVisible, countdown, exit]);

  useTVEventHandler((evt: HWEvent) => {
    if (evt.eventKeyAction !== KEY_DOWN || menu) {
      return;
    }
    if (countdown !== null) {
      if (evt.eventType === 'select') {
        playNext();
      }
      return;
    }
    switch (evt.eventType) {
      case 'playpause':
      case 'pause':
        togglePause();
        break;
      case 'left':
      case 'rewind':
      case 'skip_backward':
        if (!osdVisible || evt.eventType !== 'left') {
          seekBy(-1);
        }
        break;
      case 'right':
      case 'forward':
      case 'skip_forward':
        if (!osdVisible || evt.eventType !== 'right') {
          seekBy(1);
        }
        break;
      case 'select':
        if (!osdVisible) {
          togglePause();
        } else {
          showOsd();
        }
        break;
      case 'up':
      case 'down':
      case 'menu':
        showOsd();
        break;
    }
  });

  return (
    <View style={styles.root}>
      {ready && (
        <>
          <KeplerVideoSurfaceView
            style={styles.surface}
            onSurfaceViewCreated={handle => {
              log('surface created');
              surfaceHandle.current = handle;
              video.current?.setSurfaceHandle(handle);
              startPlayback();
            }}
            onSurfaceViewDestroyed={handle => {
              video.current?.clearSurfaceHandle(handle);
              surfaceHandle.current = null;
            }}
          />
          <KeplerCaptionsView
            style={styles.captions}
            show={stream?.subtitleStreamIndex !== undefined}
            onCaptionViewCreated={handle => {
              captionHandle.current = handle;
              video.current?.setCaptionViewHandle(handle);
            }}
            onCaptionViewDestroyed={handle => {
              video.current?.clearCaptionViewHandle(handle);
              captionHandle.current = null;
            }}
          />
        </>
      )}
      {buffering && !error && (
        <View style={styles.center} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
      {error && (
        <View style={styles.center}>
          <Text variant="heading">{error}</Text>
        </View>
      )}
      {osdVisible && item && countdown === null && (
        <Osd
          title={itemTitle(item)}
          subtitle={item.Type === 'Episode' ? itemSubtitle(item) : undefined}
          position={position}
          duration={duration}
          paused={paused}
          stream={stream}
          hasNext={!!next}
          onTogglePause={togglePause}
          onSeek={seekBy}
          onAudio={() => setMenu('audio')}
          onSubtitles={() => setMenu('subtitles')}
          onNext={playNext}
          onInteract={showOsd}
        />
      )}
      {menu && stream && (
        <TrackMenu
          title={menu === 'audio' ? t('audio') : t('subtitles')}
          options={
            menu === 'audio'
              ? stream.audioStreams.map(a => ({index: a.Index ?? -1, label: a.DisplayTitle ?? String(a.Index)}))
              : [{index: -1, label: t('none')}, ...stream.subtitles.map(s => ({index: s.index, label: s.label}))]
          }
          selected={menu === 'audio' ? stream.audioStreamIndex : stream.subtitleStreamIndex ?? -1}
          onSelect={menu === 'audio' ? chooseAudio : chooseSubtitle}
        />
      )}
      {countdown !== null && next && (
        <View style={[styles.nextUp, {backgroundColor: colors.surfaceContainer}]}>
          <Text variant="heading">{itemTitle(next)}</Text>
          <Text dim>{itemSubtitle(next)}</Text>
          <Text style={styles.nextCountdown}>{t('vega_up_next_in', countdown)}</Text>
          <Text dim variant="small">
            {t('vega_play_next')}: OK
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#000'},
  surface: {...StyleSheet.absoluteFillObject, zIndex: 0},
  captions: {
    position: 'absolute',
    left: 0,
    bottom: 80,
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  center: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 3},
  nextUp: {position: 'absolute', right: 64, bottom: 64, padding: 32, borderRadius: 12, zIndex: 5, width: 560},
  nextCountdown: {marginTop: 16},
});
