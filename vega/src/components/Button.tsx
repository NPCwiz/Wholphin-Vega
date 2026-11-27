// SPDX-License-Identifier: GPL-2.0-only
import React from 'react';
import {StyleProp, StyleSheet, ViewStyle} from 'react-native';
import {sizes, useColors} from '../theme';
import {Focusable} from './Focusable';
import {Text} from './Text';

export function Button({
  title,
  onPress,
  preferredFocus,
  disabled,
  style,
  testID,
}: {
  title: string;
  onPress: () => void;
  preferredFocus?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Focusable
      onPress={onPress}
      preferredFocus={preferredFocus}
      disabled={disabled}
      scale={false}
      testID={testID}
      style={[styles.button, {backgroundColor: colors.surfaceVariant}, style]}
      focusedStyle={{backgroundColor: colors.primary}}>
      {focused => (
        <Text style={{color: focused ? colors.onPrimary : colors.onSurfaceVariant}}>{title}</Text>
      )}
    </Focusable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: sizes.radius,
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 12,
  },
});
