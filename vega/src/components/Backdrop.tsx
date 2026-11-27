// SPDX-License-Identifier: GPL-2.0-only
// Faded backdrop behind content, like Wholphin's ui/nav/Backdrop.kt.
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {backdropUrl} from '../api/images';
import {useSession} from '../state/session';
import {useColors} from '../theme';

export function Backdrop({item}: {item?: BaseItemDto}) {
  const {server} = useSession();
  const colors = useColors();
  const uri = item ? backdropUrl(server.url, item, 720) : undefined;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {uri && <Image source={{uri}} style={styles.image} resizeMode="cover" />}
      <View style={[StyleSheet.absoluteFill, {backgroundColor: colors.background, opacity: 0.72}]} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {position: 'absolute', top: 0, right: 0, width: '70%', height: '70%', opacity: 0.9},
});
