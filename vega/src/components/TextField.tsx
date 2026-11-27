// SPDX-License-Identifier: GPL-2.0-only
import React, {forwardRef, useState} from 'react';
import {StyleSheet, TextInput, TextInputProps} from 'react-native';
import {fonts, sizes, useColors} from '../theme';

export const TextField = forwardRef<TextInput, TextInputProps & {preferredFocus?: boolean}>(
  function TextField(props, ref) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const {preferredFocus, style, ...rest} = props;
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.onSurfaceVariant}
      hasTVPreferredFocus={preferredFocus}
      {...rest}
      onFocus={e => {
        setFocused(true);
        rest.onFocus?.(e);
      }}
      onBlur={e => {
        setFocused(false);
        rest.onBlur?.(e);
      }}
      style={[
        styles.input,
        {
          color: colors.onSurface,
          backgroundColor: colors.surfaceContainerHigh,
          borderColor: focused ? colors.primary : 'transparent',
        },
        style,
      ]}
    />
  );
  },
);

const styles = StyleSheet.create({
  input: {
    fontSize: fonts.body,
    borderWidth: 3,
    borderRadius: sizes.radius,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    minWidth: 600,
  },
});
