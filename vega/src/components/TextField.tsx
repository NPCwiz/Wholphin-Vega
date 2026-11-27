// SPDX-License-Identifier: GPL-2.0-only
import React, {forwardRef, useState} from 'react';
import {TextInput} from '@amazon-devices/react-native-kepler';
import {StyleSheet, TextInputProps} from 'react-native';
import {fonts, sizes, useColors} from '../theme';

type Props = Omit<TextInputProps, 'onSubmitEditing'> & {
  /** Called when the keyboard's done/search key is pressed (not when Back closes it). */
  onSubmitEditing?: () => void;
};

/**
 * Text field for the Vega on-screen keyboard. The keyboard opens when the field is
 * selected, never on screen load: focusing a TextInput while a screen mounts crashed
 * the app on Vega OS 2.1.
 */
export const TextField = forwardRef<TextInput, Props>(function TextField(props, ref) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const {style, onSubmitEditing, ...rest} = props;
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.onSurfaceVariant}
      {...(rest as object)}
      onSubmitEditing={(e: {nativeEvent: {submitAction?: string}}) => {
        // On RN 0.83 for Vega, Back on the remote submits with submitAction 'previous'.
        if (e.nativeEvent.submitAction === 'previous') {
          return;
        }
        onSubmitEditing?.();
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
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
});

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
