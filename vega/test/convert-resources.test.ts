// SPDX-License-Identifier: GPL-2.0-only
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {convertValue, localeOf} = require('../scripts/convert-android-resources');

describe('Android resource conversion', () => {
  it('converts format specifiers', () => {
    expect(convertValue('Choose %1$s')).toBe('Choose {1}');
    expect(convertValue('%.2f seconds')).toBe('{1:2} seconds');
    expect(convertValue('%s of %s')).toBe('{1} of {2}');
    expect(convertValue('100%%')).toBe('100%');
  });

  it('unescapes Android escapes and entities', () => {
    expect(convertValue("Don\\'t")).toBe("Don't");
    expect(convertValue('A &amp; B')).toBe('A & B');
    expect(convertValue('"  spaced  "')).toBe('  spaced  ');
  });

  it('maps folder qualifiers to locales', () => {
    expect(localeOf('values')).toBe('en');
    expect(localeOf('values-pt-rBR')).toBe('pt-BR');
    expect(localeOf('values-iw')).toBe('he');
    expect(localeOf('values-in')).toBe('id');
  });
});
