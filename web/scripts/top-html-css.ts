import { assertValidThemeImportSlug } from '@/lib/themeImportSlug';
import { compile, optimize } from '@tailwindcss/node';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildCmsHtmlSourceModule } from './theme-import/extract-cms-html-source';
import { extractCmsHtmlSourceClassTokens } from './theme-render-class-scan';
import { classesMissingFromBuiltCss } from './theme-render-classes';

/** tokens.css が無いときの CLI エラー接頭辞（PHP が解釈する） */
export const TOP_HTML_CSS_THEME_TOKENS_MISSING_PREFIX =
  'SHOCOTTE_TOP_HTML_CSS_THEME_TOKENS_MISSING:';

/** TOP 本文 1 locale 分 */
export type TopHtmlCssFragment = {
  sectionId: string;
  locale: string;
  html: string;
};

/** 不足 class がある断片 */
export type TopHtmlCssFragmentViolation = {
  sectionId: string;
  locale: string;
  classes: string[];
};

/**
 * 本番と同じ CSS 定義で TOP HTML の class を検証する（成果物は書き込まない）
 *
 * @param webRoot Web ソースのルート
 * @param slug 保存対象のテーマ
 * @param htmlBodies 全言語の HTML 本文
 */
export async function validateTopHtmlCss(
  webRoot: string,
  slug: string,
  htmlBodies: string[],
): Promise<string[]> {
  const css = await compileTopHtmlCss(webRoot, slug, htmlBodies);
  const source = buildCmsHtmlSourceModule(htmlBodies.join('\n'));

  return classesMissingFromBuiltCss(source, css);
}

/**
 * セクション・locale 単位で不足 class を返す（CSS は全断片まとめて 1 回生成）
 *
 * @param webRoot Web ソースのルート
 * @param slug 保存対象のテーマ
 * @param fragments セクション・locale ごとの HTML
 */
export async function validateTopHtmlCssFragments(
  webRoot: string,
  slug: string,
  fragments: TopHtmlCssFragment[],
): Promise<TopHtmlCssFragmentViolation[]> {
  const htmlBodies = fragments.map((fragment) => fragment.html);
  const css = await compileTopHtmlCss(webRoot, slug, htmlBodies);
  const violations: TopHtmlCssFragmentViolation[] = [];

  for (const fragment of fragments) {
    if (!fragment.html.includes('class')) {
      continue;
    }

    const missing = classesMissingFromBuiltCss(
      buildCmsHtmlSourceModule(fragment.html),
      css,
    );
    if (missing.length > 0) {
      violations.push({
        sectionId: fragment.sectionId,
        locale: fragment.locale,
        classes: missing,
      });
    }
  }

  return violations;
}

/**
 * TOP HTML 向けに Tailwind をコンパイルする
 *
 * @param webRoot Web ソースのルート
 * @param slug テーマ
 * @param htmlBodies 検証する HTML
 */
async function compileTopHtmlCss(
  webRoot: string,
  slug: string,
  htmlBodies: string[],
): Promise<string> {
  assertValidThemeImportSlug(slug);
  const source = buildCmsHtmlSourceModule(htmlBodies.join('\n'));
  const tokens = extractCmsHtmlSourceClassTokens(source);
  const globalPath = join(webRoot, 'src/app/globals.css');
  const themePath = join(webRoot, 'src/themes', slug, 'tokens.css');
  if (!existsSync(themePath)) {
    throw new Error(`${TOP_HTML_CSS_THEME_TOKENS_MISSING_PREFIX}${slug}`);
  }
  const compiler = await compile(
    `${readFileSync(globalPath, 'utf8')}\n${readFileSync(themePath, 'utf8')}`,
    {
      base: dirname(globalPath),
      from: globalPath,
      /** CSS の検証のみで依存ファイルの監視は行わない */
      onDependency() {},
    },
  );

  return optimize(compiler.build(tokens), {
    file: globalPath,
    minify: true,
  }).code;
}
