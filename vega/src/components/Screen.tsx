// SPDX-License-Identifier: GPL-2.0-only
import React from 'react';
import {ActivityIndicator, StyleSheet, View, ViewProps} from 'react-native';
import {sizes, useColors} from '../theme';
import {Text} from './Text';

export function Screen({style, children, padded = true, ...rest}: ViewProps & {padded?: boolean}) {
  const colors = useColors();
  return (
    <View
      {...rest}
      style={[styles.screen, {backgroundColor: colors.background}, padded && styles.padded, style]}>
      {children}
    </View>
  );
}

export function Loading() {
  const colors = useColors();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function ErrorMessage({error}: {error: unknown}) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <View style={styles.center}>
      <Text>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  padded: {padding: sizes.screenPadding},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
});
