// SPDX-License-Identifier: GPL-2.0-only
import {plural, resolveLocale, setLocale, t} from '../src/i18n';

describe('i18n', () => {
  afterEach(() => setLocale('en'));

  it('fills positional arguments', () => {
    expect(t('season_episode_number', 2, 5)).toBe('S2 E5');
    expect(t('decimal_seconds', 1.5)).toBe('1.50 seconds');
  });

  it('picks plural forms', () => {
    expect(plural('episodes_count', 1)).toBe('1 Episode');
    expect(plural('episodes_count', 3)).toBe('3 Episodes');
  });

  it('resolves locales with fallbacks', () => {
    expect(resolveLocale('pt-BR')).toBe('pt-BR');
    expect(resolveLocale('pt_PT')).toBe('pt');
    expect(resolveLocale('de-AT')).toBe('de');
    expect(resolveLocale('xx')).toBe('en');
  });

  it('uses translations and falls back to English for missing keys', () => {
    setLocale('de');
    expect(t('home')).not.toBe('');
    expect(t('vega_connect')).toBe('Connect');
  });
});
