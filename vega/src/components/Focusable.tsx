// SPDX-License-Identifier: GPL-2.0-only
// D-pad focusable wrapper: scales and outlines the focused element, like Wholphin's cards.
import React, {forwardRef, useState} from 'react';
import {StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle} from 'react-native';
import {sizes, useColors} from '../theme';

export interface FocusableProps {
  onPress?: () => void;
  onLongPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  style?: StyleProp<ViewStyle>;
  focusedStyle?: StyleProp<ViewStyle>;
  /** Grow when focused. Off for list rows and buttons in dense menus. */
  scale?: boolean;
  outline?: boolean;
  preferredFocus?: boolean;
  disabled?: boolean;
  testID?: string;
  children: React.ReactNode | ((focused: boolean) => React.ReactNode);
}

export const Focusable = forwardRef<View, FocusableProps>(function Focusable(
  {
    onPress,
    onLongPress,
    onFocus,
    onBlur,
    style,
    focusedStyle,
    scale = true,
    outline = true,
    preferredFocus,
    disabled,
    testID,
    children,
  },
  ref,
) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <TouchableOpacity
      ref={ref as never}
      activeOpacity={1}
      hasTVPreferredFocus={preferredFocus}
      disabled={disabled}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      onFocus={() => {
        setFocused(true);
        onFocus?.();
      }}
      onBlur={() => {
        setFocused(false);
        onBlur?.();
      }}
      style={[
        styles.base,
        style,
        focused && scale && {transform: [{scale: sizes.focusScale}]},
        focused && outline && {borderColor: colors.onSurface},
        focused && focusedStyle,
        disabled && styles.disabled,
      ]}>
      {typeof children === 'function' ? children(focused) : children}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  base: {borderWidth: 3, borderColor: 'transparent', borderRadius: sizes.radius},
  disabled: {opacity: 0.4},
});
