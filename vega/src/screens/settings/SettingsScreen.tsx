// SPDX-License-Identifier: GPL-2.0-only
// App settings. A subset of Wholphin's preferences (ui/preferences, AppPreference.kt).
import {useNavigation} from '@amazon-devices/react-navigation__native';
import React from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Focusable} from '../../components/Focusable';
import {WithDrawer} from '../../components/NavDrawer';
import {Text} from '../../components/Text';
import {t} from '../../i18n';
import type {AppNav} from '../../navigation/types';
import {usePreferences, useSession, useSessionContext} from '../../state/session';
import {AppPreferences} from '../../state/storage';
import {sizes, THEME_NAMES, useColors} from '../../theme';
import {APP_VERSION} from '../../util/version';

const BITRATES = [2e6, 4e6, 8e6, 10e6, 15e6, 20e6, 40e6, 60e6, 80e6, 100e6, 120e6];

function cycle<T>(values: T[], current: T): T {
  const i = values.indexOf(current);
  return values[(i + 1) % values.length];
}

function Row({
  label,
  value,
  onPress,
  preferredFocus,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  preferredFocus?: boolean;
}) {
  const colors = useColors();
  return (
    <Focusable
      scale={false}
      preferredFocus={preferredFocus}
      onPress={onPress}
      style={styles.row}
      focusedStyle={{backgroundColor: colors.surfaceContainerHigh}}>
      <Text>{label}</Text>
      {value !== undefined && <Text dim>{value}</Text>}
    </Focusable>
  );
}

function Section({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <View style={styles.section}>
      <Text variant="heading" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function SettingsScreen() {
  const navigation = useNavigation<AppNav>();
  const [prefs, update] = usePreferences();
  const {server, user} = useSession();
  const {switchUser, signOut} = useSessionContext();
  const onOff = (v: boolean) => (v ? '✓' : '✗');
  const seconds = (n: number) => t('duration_seconds', n);
  const set = <K extends keyof AppPreferences>(key: K, value: AppPreferences[K]) => update({[key]: value});

  return (
    <WithDrawer selected="settings">
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" style={styles.title}>
          {t('settings')}
        </Text>
        <Section title={t('vega_interface')}>
          <Row
            preferredFocus
            label={t('vega_theme')}
            value={prefs.theme}
            onPress={() => set('theme', cycle(THEME_NAMES as string[], prefs.theme))}
          />
          <Row
            label={t('combine_continue_next')}
            value={onOff(prefs.combineContinueNext)}
            onPress={() => set('combineContinueNext', !prefs.combineContinueNext)}
          />
          <Row
            label={t('vega_show_titles')}
            value={onOff(prefs.showTitles)}
            onPress={() => set('showTitles', !prefs.showTitles)}
          />
        </Section>
        <Section title={t('vega_playback')}>
          <Row
            label={t('skip_forward_preference')}
            value={seconds(prefs.skipForwardSeconds)}
            onPress={() => set('skipForwardSeconds', cycle([10, 15, 30, 60], prefs.skipForwardSeconds))}
          />
          <Row
            label={t('skip_back_preference')}
            value={seconds(prefs.skipBackSeconds)}
            onPress={() => set('skipBackSeconds', cycle([5, 10, 15, 30], prefs.skipBackSeconds))}
          />
          <Row
            label={t('skip_back_on_resume_preference')}
            value={seconds(prefs.skipBackOnResumeSeconds)}
            onPress={() =>
              set('skipBackOnResumeSeconds', cycle([0, 2, 5, 10], prefs.skipBackOnResumeSeconds))
            }
          />
          <Row
            label={t('auto_play_next')}
            value={onOff(prefs.autoPlayNext)}
            onPress={() => set('autoPlayNext', !prefs.autoPlayNext)}
          />
          <Row
            label={t('auto_play_next_delay')}
            value={seconds(prefs.autoPlayNextDelaySeconds)}
            onPress={() =>
              set('autoPlayNextDelaySeconds', cycle([0, 5, 10, 15, 30], prefs.autoPlayNextDelaySeconds))
            }
          />
          <Row
            label={t('vega_max_bitrate')}
            value={`${prefs.maxBitrate / 1e6} Mbps`}
            onPress={() => set('maxBitrate', cycle(BITRATES, prefs.maxBitrate))}
          />
        </Section>
        <Section title={t('vega_account')}>
          <Row label={t('switch_user')} value={`${user.name} @ ${server.name}`} onPress={switchUser} />
          <Row label={t('vega_sign_out')} onPress={signOut} />
        </Section>
        <Section title={t('about')}>
          <Row label={t('license_info')} value={`Wholphin for Vega ${APP_VERSION}`} onPress={() => navigation.navigate('License')} />
        </Section>
      </ScrollView>
    </WithDrawer>
  );
}

export function LicenseScreen() {
  return (
    <WithDrawer selected="settings">
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" style={styles.title}>
          {t('license_info')}
        </Text>
        <Focusable scale={false} preferredFocus onPress={() => undefined} style={styles.row}>
          <Text style={styles.license}>{t('vega_about')}</Text>
        </Focusable>
      </ScrollView>
    </WithDrawer>
  );
}

const styles = StyleSheet.create({
  content: {padding: sizes.screenPadding, width: 1100},
  title: {marginBottom: 24},
  section: {marginBottom: 32},
  sectionTitle: {marginBottom: 8},
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  license: {lineHeight: 32},
});
