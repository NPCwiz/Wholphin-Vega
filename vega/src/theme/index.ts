// SPDX-License-Identifier: GPL-2.0-only
import {createContext, useContext} from 'react';
import {THEMES, ThemeName} from '../generated/themes';

type AllKeys<T> = T extends unknown ? keyof T : never;
/** Every color name any theme defines. */
export type Colors = {[K in AllKeys<(typeof THEMES)[ThemeName]>]: string};

export const DEFAULT_THEME: ThemeName = 'purple';

const ALL = THEMES as unknown as Record<string, Partial<Colors>>;

/** Theme colors, with any color a theme doesn't define taken from the default theme. */
export function colorsFor(name: string | undefined): Colors {
  // Blue defines every color; some themes (purple) leave out the surfaceContainer* tones.
  return {
    ...(ALL.blue as Colors),
    ...ALL[DEFAULT_THEME],
    ...(ALL[name ?? DEFAULT_THEME] ?? {}),
  };
}

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export const ThemeContext = createContext<Colors>(colorsFor(DEFAULT_THEME));

export function useColors(): Colors {
  return useContext(ThemeContext);
}

/** Layout sizes for a 1920x1080 TV canvas. */
export const sizes = {
  screenPadding: 48,
  drawerCollapsed: 88,
  drawerExpanded: 320,
  posterWidth: 180,
  posterHeight: 270,
  thumbWidth: 320,
  thumbHeight: 180,
  rowGap: 24,
  focusScale: 1.08,
  radius: 8,
};

export const fonts = {
  title: 40,
  heading: 30,
  body: 22,
  small: 18,
};
