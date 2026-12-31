/**
 * emit する TSX が t() / ts() を使うときの import と setup
 */
import { match } from 'ts-pattern';

/** ページ emit 用 i18n 前処理 */
export type ThemePageI18nPreamble = {
  imports: string;
  setup: string;
  async: boolean;
};

/** props 等ですでに束縛されている識別子（再宣言・再 fetch しない） */
export type ThemePageI18nPreambleOptions = {
  providedBindings?: readonly string[];
};

/** preamble 組み立ての中間判定 */
type ThemePageI18nNeeds = {
  needsFetch: boolean;
  usesT: boolean;
  usesTs: boolean;
};

/**
 * 製品 t() または PublicPagination（t を props で渡す）が必要か
 *
 * @param jsxBody 変換済み JSX
 */
function jsxNeedsPublicTranslate(jsxBody: string): boolean {
  return (
    /\{t\(['"]/.test(jsxBody) ||
    jsxBody.includes('PublicPagination') ||
    jsxBody.includes('PublicEcPriceStack')
  );
}

/**
 * publicI18n ペイロードを JSX が参照するか
 *
 * @param jsxBody 変換済み JSX
 */
function jsxNeedsPublicI18nPayload(jsxBody: string): boolean {
  return (
    jsxNeedsPublicTranslate(jsxBody) ||
    /\{ts\(['"]/.test(jsxBody) ||
    jsxBody.includes('formatPublishedDate(') ||
    jsxBody.includes('publicHref(')
  );
}

/**
 * props 済みを踏まえた fetch / t / ts の要否
 *
 * @param jsxBody 変換済み JSX
 * @param options preamble オプション
 */
function resolveThemePageI18nNeeds(
  jsxBody: string,
  options: ThemePageI18nPreambleOptions | undefined,
): ThemePageI18nNeeds | null {
  const provided = new Set(options?.providedBindings ?? []);
  const needsPayload = jsxNeedsPublicI18nPayload(jsxBody);
  if (!needsPayload) {
    return null;
  }

  return {
    needsFetch: !provided.has('publicI18n'),
    usesT: jsxNeedsPublicTranslate(jsxBody) && !provided.has('t'),
    usesTs: /\{ts\(['"]/.test(jsxBody),
  };
}

/**
 * preamble の import 行
 *
 * @param needs 要否
 */
function themePageI18nImportLines(needs: ThemePageI18nNeeds): string[] {
  const lines: string[] = [];
  if (needs.needsFetch && needs.usesT) {
    lines.push(`import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';`);
  } else if (needs.needsFetch) {
    lines.push(`import { fetchPublicI18n } from '@/lib/publicI18nServer';`);
  } else if (needs.usesT) {
    lines.push(
      `import { createServerPublicTranslate } from '@/lib/publicI18nServer';`,
    );
  }

  if (needs.usesTs) {
    lines.push(
      `import { createServerThemeTranslate } from '@/lib/themeI18nServer';`,
    );
  }

  return lines;
}

/**
 * preamble の setup 行
 *
 * @param needs 要否
 * @param slug テーマ slug
 */
function themePageI18nSetupLines(
  needs: ThemePageI18nNeeds,
  slug: string,
): string[] {
  const lines: string[] = [];
  if (needs.needsFetch) {
    lines.push(`  const publicI18n = await fetchPublicI18n();`);
  }

  if (needs.usesT) {
    lines.push(`  const t = createServerPublicTranslate(publicI18n);`);
  }

  if (needs.usesTs) {
    lines.push(
      `  const ts = await createServerThemeTranslate(${JSON.stringify(slug)}, publicI18n);`,
    );
  }

  return lines;
}

/**
 * JSX が製品 t() / テーマ ts() を参照するか判定し preamble を返す
 *
 * @param jsxBody 変換済み JSX
 * @param slug テーマ slug
 * @param options props 済み束縛など
 */
export function buildThemePageI18nPreamble(
  jsxBody: string,
  slug: string,
  options?: ThemePageI18nPreambleOptions,
): ThemePageI18nPreamble {
  const needs = resolveThemePageI18nNeeds(jsxBody, options);
  if (needs === null) {
    return { imports: '', setup: '', async: false };
  }

  if (!needs.needsFetch && !needs.usesT && !needs.usesTs) {
    return { imports: '', setup: '', async: false };
  }

  const importLines = themePageI18nImportLines(needs);
  const setupLines = themePageI18nSetupLines(needs, slug);

  return {
    imports: importLines.length > 0 ? `${importLines.join('\n')}\n` : '',
    setup: setupLines.length > 0 ? `${setupLines.join('\n')}\n` : '',
    async: needs.needsFetch || needs.usesTs,
  };
}

/** FormView クライアント emit 用 i18n 前処理 */
export type ThemeFormViewI18nPreamble = {
  imports: string;
  setup: string;
};

/**
 * クライアント FormView が t() / ts() を使うときの import と setup
 *
 * @param jsxBody 変換済み JSX
 * @param slug テーマ slug
 */
export function buildFormViewI18nPreamble(
  jsxBody: string,
  slug: string,
): ThemeFormViewI18nPreamble {
  const usesT = /\{t\(['"]/.test(jsxBody);
  const usesTs = /\{ts\(['"]/.test(jsxBody);

  const usesPublicHref = jsxBody.includes('publicHref(');

  if (!usesT && !usesTs && !usesPublicHref) {
    return { imports: '', setup: '' };
  }

  const imports: string[] = [];
  const setupLines: string[] = [];
  appendFormViewVisitorI18n(usesT, usesPublicHref, imports, setupLines);

  if (usesTs) {
    imports.push("import { useThemeI18n } from '@/hooks/useThemeI18n';");
    setupLines.push(`  const { ts } = useThemeI18n(${JSON.stringify(slug)});`);
  }

  return {
    imports: imports.length > 0 ? `${imports.join('\n')}\n` : '',
    setup: setupLines.length > 0 ? `${setupLines.join('\n')}\n` : '',
  };
}

/**
 * FormView の訪問者 locale（t / publicHref）
 *
 * @param usesT          製品 t() を使うか
 * @param usesPublicHref publicHref を使うか
 * @param imports        import 行
 * @param setupLines     本体前の束縛
 */
function appendFormViewVisitorI18n(
  usesT: boolean,
  usesPublicHref: boolean,
  imports: string[],
  setupLines: string[],
): void {
  if (!usesT && !usesPublicHref) {
    return;
  }

  imports.push("import { usePublicI18n } from '@/hooks/usePublicI18n';");
  setupLines.push(
    ...match({ usesT, usesPublicHref })
      .with({ usesT: true, usesPublicHref: true }, () => [
        '  const publicI18n = usePublicI18n();',
        '  const { t } = publicI18n;',
      ])
      .with({ usesT: true, usesPublicHref: false }, () => [
        '  const { t } = usePublicI18n();',
      ])
      .with({ usesT: false, usesPublicHref: true }, () => [
        '  const publicI18n = usePublicI18n();',
      ])
      .otherwise(() => []),
  );
}

/**
 * layout が t() / ts() を使うか
 *
 * @param jsxBody 変換済み JSX
 */
export function layoutUsesThemePageI18n(jsxBody: string): boolean {
  return (
    /\{t\(['"]/.test(jsxBody) ||
    /\{ts\(['"]/.test(jsxBody) ||
    jsxBody.includes('formatPublishedDate(') ||
    jsxBody.includes('publicHref(')
  );
}
