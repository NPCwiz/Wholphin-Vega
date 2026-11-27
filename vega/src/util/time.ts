// SPDX-License-Identifier: GPL-2.0-only
// Jellyfin uses 100ns ticks. Formatting follows Wholphin's ui/Formatting.kt.
import {t} from '../i18n';

export const TICKS_PER_SECOND = 10_000_000;

export const ticksToSeconds = (ticks: number | null | undefined) => (ticks ?? 0) / TICKS_PER_SECOND;
export const secondsToTicks = (seconds: number) => Math.round(seconds * TICKS_PER_SECOND);

/** "1h 42m" style runtime. */
export function formatRuntime(ticks: number | null | undefined): string | undefined {
  if (!ticks) {
    return undefined;
  }
  const totalMinutes = Math.round(ticksToSeconds(ticks) / 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) {
    return t('duration_hours_minutes', h, m);
  }
  if (h > 0) {
    return t('duration_hours', h);
  }
  return t('duration_minutes', m);
}

/** Player clock: 1:02:03 or 2:03. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Clock time when something of the given remaining length would finish. */
export function endsAt(remainingSeconds: number, now = new Date()): string {
  const end = new Date(now.getTime() + remainingSeconds * 1000);
  try {
    return end.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
  } catch {
    return `${end.getHours()}:${String(end.getMinutes()).padStart(2, '0')}`;
  }
}
