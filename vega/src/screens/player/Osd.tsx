// SPDX-License-Identifier: GPL-2.0-only
// Player controls overlay and track picker. Port of ui/playback/overlay/*.
import React from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Focusable} from '../../components/Focusable';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {PlayableStream} from '../../playback/stream';
import {sizes, useColors} from '../../theme';
import {endsAt, formatClock} from '../../util/time';

function OsdButton({
  label,
  onPress,
  onFocus,
  preferredFocus,
}: {
  label: string;
  onPress: () => void;
  onFocus: () => void;
  preferredFocus?: boolean;
}) {
  const colors = useColors();
  return (
    <Focusable
      scale={false}
      preferredFocus={preferredFocus}
      onPress={onPress}
      onFocus={onFocus}
      style={styles.button}
      focusedStyle={{backgroundColor: colors.primary}}>
      {focused => <Text style={{color: focused ? colors.onPrimary : colors.onSurface}}>{label}</Text>}
    </Focusable>
  );
}

export function Osd(props: {
  title: string;
  subtitle?: string;
  position: number;
  duration: number;
  paused: boolean;
  stream: PlayableStream | null;
  hasNext: boolean;
  onTogglePause: () => void;
  onSeek: (direction: 1 | -1) => void;
  onAudio: () => void;
  onSubtitles: () => void;
  onNext: () => void;
  onInteract: () => void;
}) {
  const colors = useColors();
  const pct = props.duration > 0 ? Math.min(100, (props.position / props.duration) * 100) : 0;
  const remaining = Math.max(0, props.duration - props.position);
  return (
    <View style={styles.osd}>
      <View style={styles.scrim} />
      <Text variant="title" numberOfLines={1}>
        {props.title}
      </Text>
      {props.subtitle && <Text dim>{props.subtitle}</Text>}
      <View style={styles.timeline}>
        <Text variant="small">{formatClock(props.position)}</Text>
        <View style={[styles.track, {backgroundColor: colors.surfaceVariant}]}>
          <View style={[styles.fill, {width: `${pct}%`, backgroundColor: colors.primary}]} />
        </View>
        <Text variant="small">-{formatClock(remaining)}</Text>
      </View>
      <View style={styles.row}>
        <OsdButton
          preferredFocus
          label={props.paused ? `▶ ${t('play')}` : '❚❚'}
          onPress={props.onTogglePause}
          onFocus={props.onInteract}
        />
        <OsdButton label="⟲" onPress={() => props.onSeek(-1)} onFocus={props.onInteract} />
        <OsdButton label="⟳" onPress={() => props.onSeek(1)} onFocus={props.onInteract} />
        {!!props.stream?.audioStreams.length && (
          <OsdButton label={t('audio')} onPress={props.onAudio} onFocus={props.onInteract} />
        )}
        {!!props.stream?.subtitles.length && (
          <OsdButton label={t('subtitles')} onPress={props.onSubtitles} onFocus={props.onInteract} />
        )}
        {props.hasNext && <OsdButton label="⏭" onPress={props.onNext} onFocus={props.onInteract} />}
        <View style={styles.spacer} />
        <Text dim variant="small">
          {props.duration > 0 ? t('ends_at', endsAt(remaining)) : ''}
          {props.stream ? `   ${props.stream.playMethod}` : ''}
        </Text>
      </View>
    </View>
  );
}

export function TrackMenu({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: {index: number; label: string}[];
  selected?: number;
  onSelect: (index: number) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.menu, {backgroundColor: colors.surfaceContainer}]}>
      <Text variant="heading" style={styles.menuTitle}>
        {title}
      </Text>
      <ScrollView>
        {options.map(o => (
          <Focusable
            key={o.index}
            scale={false}
            preferredFocus={o.index === selected}
            onPress={() => onSelect(o.index)}
            style={styles.menuItem}
            focusedStyle={{backgroundColor: colors.surfaceContainerHigh}}>
            <Text numberOfLines={1}>
              {o.index === selected ? '● ' : '○ '}
              {o.label}
            </Text>
          </Focusable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  osd: {position: 'absolute', left: 0, right: 0, bottom: 0, padding: sizes.screenPadding, zIndex: 4},
  scrim: {...StyleSheet.absoluteFillObject, backgroundColor: '#000', opacity: 0.6},
  timeline: {flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 16},
  track: {flex: 1, height: 8, borderRadius: 4, marginHorizontal: 16, overflow: 'hidden'},
  fill: {height: 8},
  row: {flexDirection: 'row', alignItems: 'center'},
  button: {paddingHorizontal: 22, paddingVertical: 10, marginRight: 12, borderRadius: 24},
  spacer: {flex: 1},
  menu: {position: 'absolute', right: 0, top: 0, bottom: 0, width: 560, padding: 32, zIndex: 6},
  menuTitle: {marginBottom: 16},
  menuItem: {paddingHorizontal: 16, paddingVertical: 12},
});
