// SPDX-License-Identifier: GPL-2.0-only
// String lookup for the strings converted from Wholphin's Android resources.
import {LOCALES, StringValue} from '../generated/strings';
import en from '../generated/strings/en.json';
import extraEn from './extra-en.json';

/** Keys from Wholphin's strings.xml plus Vega-only strings (English only for now). */
export type StringKey = keyof typeof en | keyof typeof extraEn;
type Table = Record<string, StringValue>;

const english: Table = {...LOCALES.en, ...extraEn};
let current: Table = english;
let currentLocale = 'en';

/** Picks the best matching locale: exact (pt-BR), then language only (pt), then English. */
export function resolveLocale(requested: string | undefined): string {
  if (!requested) {
    return 'en';
  }
  const normalized = requested.replace('_', '-');
  if (LOCALES[normalized]) {
    return normalized;
  }
  const lang = normalized.split('-')[0];
  if (LOCALES[lang]) {
    return lang;
  }
  const regional = Object.keys(LOCALES).find(l => l.split('-')[0] === lang);
  return regional ?? 'en';
}

export function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

export function setLocale(requested: string | undefined) {
  currentLocale = resolveLocale(requested);
  current = currentLocale === 'en' ? english : LOCALES[currentLocale];
}

export function getLocale() {
  return currentLocale;
}

function format(template: string, args: (string | number)[]): string {
  return template.replace(/\{(\d+)(?::(\d+))?\}/g, (m, idx, prec) => {
    const value = args[Number(idx) - 1];
    if (value === undefined) {
      return m;
    }
    if (prec !== undefined && typeof value === 'number') {
      return value.toFixed(Number(prec));
    }
    return String(value);
  });
}

function lookup(key: StringKey): StringValue | undefined {
  return current[key] ?? english[key];
}

/** Translated string with {1}, {2}... filled from args. Falls back to English, then the key. */
export function t(key: StringKey, ...args: (string | number)[]): string {
  const v = lookup(key);
  if (typeof v === 'string') {
    return format(v, args);
  }
  if (v && !Array.isArray(v)) {
    return format(v.other ?? Object.values(v)[0] ?? key, args);
  }
  return key;
}

/** Plural string: count picks the form and is also argument {1}. */
export function plural(key: StringKey, count: number, ...args: (string | number)[]): string {
  const v = lookup(key);
  if (!v || typeof v === 'string' || Array.isArray(v)) {
    return t(key, count, ...args);
  }
  let form = 'other';
  try {
    form = new Intl.PluralRules(currentLocale).select(count);
  } catch {
    form = count === 1 ? 'one' : 'other';
  }
  if (count === 0 && v.zero) {
    form = 'zero';
  }
  return format(v[form] ?? v.other ?? '', [count, ...args]);
}

export function stringArray(key: StringKey): string[] {
  const v = lookup(key);
  return Array.isArray(v) ? v : [];
}
