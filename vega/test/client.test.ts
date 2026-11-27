// SPDX-License-Identifier: GPL-2.0-only
import {normalizeServerInput} from '../src/api/client';

describe('normalizeServerInput', () => {
  it('adds http and strips trailing slashes', () => {
    expect(normalizeServerInput(' 192.168.1.5:8096/ ')).toBe('http://192.168.1.5:8096');
    expect(normalizeServerInput('https://jf.example.com//')).toBe('https://jf.example.com');
  });
});
