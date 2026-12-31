/**
 * フェーズ 7: 部品 HTML の変換前リンター。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertValidThemeImportSlug } from './brief';
import {
  getThemePartById,
  getThemePartByInputFileName,
  isKnownSlotForPart,
  type ThemePartId,
} from './catalog';
import {
  lintShocotteTokensAcrossFiles,
  lintShocotteTokensInHtml,
} from './extract-theme-tokens';
import { lintLayoutShellViolations } from './layout-shell-violations';
import { lintBindKeyViolations } from './lint-part-html-binds';
import { lintEcPartViewFormWrapperViolations } from './lint-part-html-ec';
import { lintEcViewChromeI18nInHtml } from './lint-part-html-ec-chrome-i18n';
import { lintLayoutFooterBindViolations } from './lint-part-html-footer-binds';
import { lintFooterLinkColumnsViolations } from './lint-part-html-footer-link-columns';
import { lintFormViewViolations } from './lint-part-html-form-view';
import { lintLayoutShellHeaderChromeViolations } from './lint-part-html-header-chrome';
import { lintHomeArticlesChromeI18nInHtml } from './lint-part-html-home-articles-i18n';
import {
  lintArticleListOperationalI18nKeysInHtml,
  lintI18nKeysInHtml,
} from './lint-part-html-i18n';
import { lintListMapSlotViolations } from './lint-part-html-list-map';
import { lintMemberPartFormViewWrapperViolations } from './lint-part-html-member';
import { lintPaginationSlotViolations } from './lint-part-html-pagination';
import { lintTopPageModeRegions } from './lint-part-html-top-mode';
import { lintTopHomeSectionRegions } from './lint-part-html-top-section';
import { listShocotteSlotIdsFromHtml } from './lint-part-html-tree';
import { lintThemeImportDirectoryManifestI18n } from './lint-theme-import-directory-i18n';
import type { ThemeImportStrings } from './manifest';
import { collectThemeImportMarkupViolations } from './markup-violations';
import { themeImportViolation } from './violation-codes';

export { lintTopPageModeRegions } from './lint-part-html-top-mode';
export { lintTopHomeSectionRegions } from './lint-part-html-top-section';
export { listShocotteSlotIdsFromHtml } from './lint-part-html-tree';

/** リンター結果 */
export interface ThemePartLintResult {
  violations: string[];
  warnings: string[];
}

const DYNAMIC_VALUE_PATTERN = /\{(?:siteName|siteTitle|children|articles)}/i;

/**
 * data-shocotte-slot="user-menu" が header 内にあるか
 *
 * @param html 部品 HTML
 */
export function isUserMenuSlotInsideHeader(html: string): boolean {
  const slotIndex = html.search(/data-shocotte-slot=["']user-menu["']/);
  if (slotIndex === -1) {
    return true;
  }

  const headerOpen = html.search(/<header[\s>]/);
  const headerClose = html.indexOf('</header>');
  if (headerOpen === -1 || headerClose === -1 || headerClose < headerOpen) {
    return false;
  }

  return slotIndex > headerOpen && slotIndex < headerClose;
}

/**
 * 1 部品分の HTML を検証する
 *
 * @param options slug・部品 ID・HTML 本文
 */
export function lintThemePartHtml(options: {
  slug: string;
  partId: ThemePartId;
  html: string;
  fileName?: string;
  manifestStrings?: ThemeImportStrings;
}): ThemePartLintResult {
  assertValidThemeImportSlug(options.slug);
  const part = getThemePartById(options.partId);
  const fileName = options.fileName ?? part.inputFileName;

  const violations: string[] = [];
  const warnings: string[] = [];

  violations.push(
    ...collectThemeImportMarkupViolations(options.html, fileName),
  );

  const slotIds = listShocotteSlotIdsFromHtml(options.html);
  for (const slotId of slotIds) {
    if (!isKnownSlotForPart(options.partId, slotId)) {
      violations.push(
        themeImportViolation('slot.unknown', {
          fileName,
          slotId,
          partId: options.partId,
        }),
      );
    }
  }

  violations.push(
    ...lintBindKeyViolations({
      html: options.html,
      fileName,
    }),
  );

  for (const slot of part.slots) {
    if (slot.requiredInInput && !slotIds.includes(slot.id)) {
      warnings.push(
        `File "${fileName}": recommended data-shocotte-slot "${slot.id}" is missing (${slot.description})`,
      );
    }
  }

  if (DYNAMIC_VALUE_PATTERN.test(options.html)) {
    warnings.push(
      `File "${fileName}": dynamic values should use data-shocotte-slot instead of template literals in HTML`,
    );
  }

  violations.push(
    ...lintPartSpecificViolations({
      slug: options.slug,
      partId: options.partId,
      html: options.html,
      fileName,
    }),
  );

  violations.push(
    ...lintListMapSlotViolations({
      partId: options.partId,
      html: options.html,
      fileName,
    }),
  );

  violations.push(
    ...lintPaginationSlotViolations({
      partId: options.partId,
      html: options.html,
      fileName,
    }),
  );

  violations.push(...lintShocotteTokensInHtml(options.html, fileName));

  violations.push(
    ...lintI18nKeysInHtml(options.html, fileName, options.manifestStrings),
  );

  violations.push(
    ...lintEcViewChromeI18nInHtml({
      partId: options.partId,
      html: options.html,
      fileName,
      manifestStrings: options.manifestStrings,
    }),
  );

  return { violations, warnings };
}

/**
 * 部品固有の追加検証を行う
 *
 * @param options slug・部品 ID・HTML・ラベル
 */
function lintPartSpecificViolations(options: {
  slug: string;
  partId: ThemePartId;
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];

  if (options.partId === 'layout.shell') {
    violations.push(
      ...lintLayoutShellViolations({
        slug: options.slug,
        html: options.html,
        fileName: options.fileName,
      }),
    );

    violations.push(
      ...lintLayoutShellHeaderChromeViolations({
        html: options.html,
        fileName: options.fileName,
      }),
    );

    if (!isUserMenuSlotInsideHeader(options.html)) {
      violations.push(
        themeImportViolation('layout.user_menu_outside_header', {
          fileName: options.fileName,
        }),
      );
    }

    violations.push(
      ...lintLayoutFooterBindViolations({
        html: options.html,
        fileName: options.fileName,
      }),
    );

    violations.push(
      ...lintFooterLinkColumnsViolations({
        html: options.html,
        fileName: options.fileName,
      }),
    );
  }

  if (options.partId === 'page.top') {
    violations.push(
      ...lintTopPageModeRegions({
        html: options.html,
        fileName: options.fileName,
      }),
    );
  }

  if (options.partId === 'page.home') {
    violations.push(
      ...lintTopHomeSectionRegions({
        html: options.html,
        fileName: options.fileName,
      }),
    );
    violations.push(
      ...lintHomeArticlesChromeI18nInHtml(options.html, options.fileName),
    );
  }

  if (options.partId === 'page.form') {
    violations.push(
      ...lintFormViewViolations({
        html: options.html,
        fileName: options.fileName,
      }),
    );
  }

  if (options.partId === 'page.article-list') {
    violations.push(
      ...lintArticleListOperationalI18nKeysInHtml(
        options.html,
        options.fileName,
      ),
    );
  }

  violations.push(
    ...lintMemberPartFormViewWrapperViolations({
      partId: options.partId,
      html: options.html,
      fileName: options.fileName,
    }),
  );

  violations.push(
    ...lintEcPartViewFormWrapperViolations({
      partId: options.partId,
      html: options.html,
      fileName: options.fileName,
    }),
  );

  return violations;
}

/**
 * 入力ディレクトリ内の部品 HTML を検証する
 *
 * @param options slug と入力ディレクトリ
 */
export function lintThemePartDirectory(options: {
  slug: string;
  inputDir: string;
}): ThemePartLintResult {
  assertValidThemeImportSlug(options.slug);

  if (!existsSync(options.inputDir)) {
    throw new Error(`Input directory does not exist: ${options.inputDir}`);
  }

  const violations: string[] = [];
  const warnings: string[] = [];

  const manifestLint = lintThemeImportDirectoryManifestI18n(options.inputDir);
  const manifestStrings = manifestLint.manifestStrings;
  violations.push(...manifestLint.violations);
  warnings.push(...manifestLint.warnings);

  const htmlFiles = readdirSync(options.inputDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => entry.name)
    .sort();

  const fileEntries: Array<{ fileName: string; html: string }> = [];

  for (const fileName of htmlFiles) {
    const part = getThemePartByInputFileName(fileName);
    if (!part) {
      violations.push(themeImportViolation('file.unrecognized', { fileName }));
      continue;
    }

    const html = readFileSync(join(options.inputDir, fileName), 'utf8');
    fileEntries.push({ fileName, html });
    const result = lintThemePartHtml({
      slug: options.slug,
      partId: part.id,
      html,
      fileName,
      manifestStrings,
    });
    violations.push(...result.violations);
    warnings.push(...result.warnings);
  }

  violations.push(...lintShocotteTokensAcrossFiles(fileEntries));

  return { violations, warnings };
}
