// SPDX-License-Identifier: GPL-2.0-only
import {combineContinueAndNextUp} from '../src/api/items';
import {formatClock, formatRuntime, secondsToTicks} from '../src/util/time';

describe('time formatting', () => {
  it('formats runtimes and clocks', () => {
    expect(formatRuntime(secondsToTicks(102 * 60))).toBe('1h 42m');
    expect(formatRuntime(secondsToTicks(45 * 60))).toBe('45m');
    expect(formatRuntime(secondsToTicks(120 * 60))).toBe('2h');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(65)).toBe('1:05');
  });
});

describe('combineContinueAndNextUp', () => {
  it('drops next-up episodes for series already in progress', () => {
    const resume = [{Id: 'a', SeriesId: 's1'}, {Id: 'm'}];
    const next = [{Id: 'b', SeriesId: 's1'}, {Id: 'c', SeriesId: 's2'}, {Id: 'm'}];
    expect(combineContinueAndNextUp(resume, next).map(i => i.Id)).toEqual(['a', 'm', 'c']);
  });
});
