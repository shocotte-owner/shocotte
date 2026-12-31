/**
 * font-sans 先頭ファミリーを Google Fonts font-data で解決する
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Google Fonts として読む sans フォント */
export type GoogleSansFont = {
  family: string;
  exportName: string;
  localName: string;
  subsets: string[];
  /** 可変フォントは null（呼び出しから省略）。それ以外は必須 */
  weights: string[] | null;
  /** normal がある／未指定は null（呼び出しから省略） */
  styles: string[] | null;
};

const GENERIC_FONT_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'ui-rounded',
  'emoji',
  'math',
  'fangsong',
  'inherit',
  'initial',
  'unset',
  'revert',
  '-apple-system',
  'blinkmacsystemfont',
]);

const FONT_DATA_PATH = resolve(
  import.meta.dirname,
  '../../node_modules/next/dist/compiled/@next/font/dist/google/font-data.json',
);

/** font-data.json の 1 エントリ */
type GoogleFontDataEntry = {
  subsets?: string[];
  weights?: string[];
  styles?: string[];
};

let cachedFontData: Record<string, GoogleFontDataEntry> | null = null;

/**
 * next/font/google の font-data を読む
 */
function loadGoogleFontData(): Record<string, GoogleFontDataEntry> {
  if (cachedFontData !== null) {
    return cachedFontData;
  }

  if (!existsSync(FONT_DATA_PATH)) {
    cachedFontData = {};
    return cachedFontData;
  }

  cachedFontData = JSON.parse(readFileSync(FONT_DATA_PATH, 'utf8')) as Record<
    string,
    GoogleFontDataEntry
  >;

  return cachedFontData;
}

/**
 * CSS font-family 先頭のファミリー名を返す
 *
 * @param stack font-sans トークン値
 */
export function firstCssFontFamily(stack: string): string | null {
  const trimmed = stack.trim();
  if (trimmed === '') {
    return null;
  }

  let quote: "'" | '"' | null = null;
  let current = '';
  for (const ch of trimmed) {
    if (quote !== null) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }

      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }

    if (ch === ',') {
      break;
    }

    current += ch;
  }

  const family = current.trim();
  return family === '' ? null : family;
}

/**
 * 汎用ファミリーか
 *
 * @param family ファミリー名
 */
export function isGenericFontFamily(family: string): boolean {
  return (
    GENERIC_FONT_FAMILIES.has(family.toLowerCase()) || family.startsWith('var(')
  );
}

/**
 * Google ファミリー名を next/font export 名にする
 *
 * @param family Google Fonts のファミリー名
 */
export function googleFontExportName(family: string): string {
  return family.replaceAll(' ', '_');
}

/**
 * export 名を layout 定数名にする
 *
 * @param exportName next/font の export 名
 */
export function googleFontLocalName(exportName: string): string {
  return exportName
    .split('_')
    .map((part, index) => {
      const lower = part.toLowerCase();
      if (index === 0) {
        return lower;
      }

      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

/**
 * 取込テーマの next/font CSS 変数名
 *
 * @param slug テーマ slug
 */
export function googleSansCssVariable(slug: string): string {
  return `--font-${slug}-sans`;
}

/**
 * font-data からファミリーを引く（大文字小文字を無視）
 *
 * @param family 先頭ファミリー
 * @param data font-data
 */
function lookupGoogleFontFamily(
  family: string,
  data: Record<string, GoogleFontDataEntry>,
): { family: string; entry: GoogleFontDataEntry } | null {
  if (data[family] !== undefined) {
    return { family, entry: data[family] };
  }

  const lower = family.toLowerCase();
  for (const [name, entry] of Object.entries(data)) {
    if (name.toLowerCase() === lower) {
      return { family: name, entry };
    }
  }

  return null;
}

/**
 * font-data にある subset だけ使う。latin があれば latin
 *
 * @param subsets font-data の subsets
 */
export function pickGoogleFontSubsets(subsets: string[] | undefined): string[] {
  if (subsets === undefined || subsets.length === 0) {
    return [];
  }

  if (subsets.includes('latin')) {
    return ['latin'];
  }

  return [subsets[0] ?? ''].filter((subset) => subset !== '');
}

const PREFERRED_STATIC_WEIGHTS = ['400', '700'] as const;

/**
 * 可変でない Google フォントの weight。可変なら省略（null）
 *
 * @param weights font-data の weights
 */
export function pickGoogleFontWeights(
  weights: string[] | undefined,
): string[] | null {
  if (weights === undefined || weights.length === 0) {
    return ['400'];
  }

  if (weights.includes('variable')) {
    return null;
  }

  const preferred = PREFERRED_STATIC_WEIGHTS.filter((weight) =>
    weights.includes(weight),
  );
  if (preferred.length > 0) {
    return [...preferred];
  }

  return [weights[0] ?? '400'];
}

/**
 * normal 以外しか無いときだけ style を付ける
 *
 * @param styles font-data の styles
 */
export function pickGoogleFontStyles(
  styles: string[] | undefined,
): string[] | null {
  if (styles === undefined || styles.length === 0) {
    return null;
  }

  if (styles.includes('normal')) {
    return null;
  }

  return [styles[0] ?? 'italic'];
}

/**
 * font-sans 先頭が Google Fonts にあればそのフォントを返す
 *
 * @param fontSans font-sans トークン値
 */
export function resolveGoogleSansFont(fontSans: string): GoogleSansFont | null {
  const first = firstCssFontFamily(fontSans);
  if (first === null || isGenericFontFamily(first)) {
    return null;
  }

  const found = lookupGoogleFontFamily(first, loadGoogleFontData());
  if (found === null) {
    return null;
  }

  const exportName = googleFontExportName(found.family);

  return {
    family: found.family,
    exportName,
    localName: googleFontLocalName(exportName),
    subsets: pickGoogleFontSubsets(found.entry.subsets),
    weights: pickGoogleFontWeights(found.entry.weights),
    styles: pickGoogleFontStyles(found.entry.styles),
  };
}
