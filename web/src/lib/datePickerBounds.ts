import { isoDateStringToDate } from '@/lib/isoDate';
import { startOfDay } from 'date-fns';
import type { Matcher } from 'react-day-picker';

/** ISO 境界（min より前 / max より後）の Matcher */
export function datePickerBoundMatchers(
  minIso?: string,
  maxIso?: string,
): Matcher[] {
  const matchers: Matcher[] = [];
  const min =
    minIso === undefined || minIso === ''
      ? undefined
      : isoDateStringToDate(minIso);
  const max =
    maxIso === undefined || maxIso === ''
      ? undefined
      : isoDateStringToDate(maxIso);
  if (min !== undefined) {
    matchers.push({ before: min });
  }
  if (max !== undefined) {
    matchers.push({ after: max });
  }

  return matchers;
}

/** プリセットの無効日と from／to 境界を合成する */
export function mergeDatePickerDisabled(
  preset: Matcher | Matcher[] | undefined,
  minIso?: string,
  maxIso?: string,
): Matcher | Matcher[] | undefined {
  const all = [
    ...flattenMatchers(preset),
    ...datePickerBoundMatchers(minIso, maxIso),
  ];
  if (all.length === 0) {
    return undefined;
  }
  if (all.length === 1) {
    return all[0];
  }

  return all;
}

/** その日がピッカーで無効か */
export function isPickerDateDisabled(
  day: Date,
  disabled: Matcher | Matcher[] | undefined,
): boolean {
  return flattenMatchers(disabled).some((matcher) =>
    matcherDisablesDay(day, matcher),
  );
}

/** Matcher を配列にする */
function flattenMatchers(preset: Matcher | Matcher[] | undefined): Matcher[] {
  if (preset === undefined) {
    return [];
  }

  return Array.isArray(preset) ? preset : [preset];
}

/** 単一 Matcher がその日を無効にするか（before / after / Date） */
function matcherDisablesDay(day: Date, matcher: Matcher): boolean {
  const d = startOfDay(day);
  if (matcher === true) {
    return true;
  }
  if (matcher === false) {
    return false;
  }
  if (matcher instanceof Date) {
    return startOfDay(matcher).getTime() === d.getTime();
  }
  if (typeof matcher === 'function') {
    return matcher(d);
  }
  if (Array.isArray(matcher)) {
    return matcher.some((inner) => matcherDisablesDay(d, inner));
  }
  if (isAfterMatcher(matcher)) {
    return d.getTime() > startOfDay(matcher.after).getTime();
  }
  if (isBeforeMatcher(matcher)) {
    return d.getTime() < startOfDay(matcher.before).getTime();
  }

  return false;
}

/** `{ after: Date }` か */
function isAfterMatcher(matcher: Matcher): matcher is { after: Date } {
  return (
    typeof matcher === 'object' &&
    matcher !== null &&
    'after' in matcher &&
    matcher.after instanceof Date
  );
}

/** `{ before: Date }` か */
function isBeforeMatcher(matcher: Matcher): matcher is { before: Date } {
  return (
    typeof matcher === 'object' &&
    matcher !== null &&
    'before' in matcher &&
    matcher.before instanceof Date
  );
}
