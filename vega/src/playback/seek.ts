// SPDX-License-Identifier: GPL-2.0-only
// D-pad seeking. Port of ui/playback/SeekAcceleration.kt: holding left/right
// seeks in bigger steps the longer the button is held.

/** Step multiplier for the n-th repeated press within a hold. */
export function seekMultiplier(repeatCount: number): number {
  if (repeatCount < 4) {
    return 1;
  }
  if (repeatCount < 10) {
    return 2;
  }
  if (repeatCount < 20) {
    return 4;
  }
  return 8;
}

export function clampPosition(seconds: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) {
    return Math.max(0, seconds);
  }
  return Math.min(Math.max(0, seconds), Math.max(0, duration - 1));
}

/** Where a resume starts, applying Wholphin's "skip back on resume" setting. */
export function resumePosition(positionSeconds: number, skipBackSeconds: number): number {
  if (positionSeconds <= 0) {
    return 0;
  }
  return Math.max(0, positionSeconds - skipBackSeconds);
}
