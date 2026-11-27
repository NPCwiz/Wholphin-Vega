// SPDX-License-Identifier: GPL-2.0-only
import React from 'react';
import {Text as RNText, TextProps} from 'react-native';
import {fonts, useColors} from '../theme';

type Variant = 'title' | 'heading' | 'body' | 'small';

export function Text({
  variant = 'body',
  dim,
  style,
  ...rest
}: TextProps & {variant?: Variant; dim?: boolean}) {
  const colors = useColors();
  return (
    <RNText
      {...rest}
      style={[
        {
          color: dim ? colors.onSurfaceVariant : colors.onSurface,
          fontSize: fonts[variant],
          fontWeight: variant === 'title' || variant === 'heading' ? '700' : '400',
        },
        style,
      ]}
    />
  );
}
