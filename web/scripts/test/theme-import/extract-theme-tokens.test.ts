import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  extractHeuristicBackgroundFromHtml,
  extractThemeTokenOverrides,
  isValidShocotteTokenValue,
  lintShocotteTokensAcrossFiles,
  lintShocotteTokensInHtml,
  listExplicitShocotteTokensFromHtml,
  resolveThemeTokenValues,
} from '../../theme-import/extract-theme-tokens';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/extract-theme-tokens (list/lint)', () => {
  /** 明示トークンを列挙する */
  it('lists explicit tokens from html', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const tokens = listExplicitShocotteTokensFromHtml(html);

    assert.deepEqual(tokens, [{ tokenId: 'accent', value: '#a855f7' }]);
  });

  /** 同じ入力は同じ抽出結果を返す */
  it('is deterministic for identical input', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const first = extractThemeTokenOverrides({
      slug: 'e2e-import',
      parts: [{ fileLabel: 'layout', html }],
    });
    const second = extractThemeTokenOverrides({
      slug: 'e2e-import',
      parts: [{ fileLabel: 'layout', html }],
    });
    assert.deepEqual(first, second);
  });

  /** 未知トークンはリンター違反 */
  it('rejects unknown token id', () => {
    const html = readThemeImportFixturePath(
      'invalid/unknown-token.layout.shell.html',
    );
    const violations = lintShocotteTokensInHtml(html, 'layout.shell.html');
    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'token.unknown'),
      ),
    );
  });

  /** 不正な色値はリンター違反 */
  it('rejects invalid token value', () => {
    const html = readThemeImportFixturePath(
      'invalid/invalid-token-value.layout.shell.html',
    );
    const violations = lintShocotteTokensInHtml(html, 'layout.shell.html');
    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'token.invalid_value'),
      ),
    );
  });

  /** 同一ファイル内の重複トークンはリンター違反 */
  it('rejects duplicate token in one file', () => {
    const html = readThemeImportFixturePath(
      'invalid/duplicate-token.layout.shell.html',
    );
    const violations = lintShocotteTokensInHtml(html, 'layout.shell.html');
    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'token.duplicate_in_file'),
      ),
    );
  });

  /** 複数ファイル間の重複トークンはリンター違反 */
  it('rejects duplicate token across files', () => {
    const layout = readThemeImportFixturePath('valid/layout.shell.html');
    const page = `<span data-shocotte-token="accent" data-shocotte-value="#111111"></span>`;
    const violations = lintShocotteTokensAcrossFiles([
      { fileName: 'layout.shell.html', html: layout },
      { fileName: 'page.home.html', html: page },
    ]);
    assert.ok(
      violations.some((message) =>
        themeImportViolationHasCode(message, 'token.duplicate_across_files'),
      ),
    );
  });
});

describe('theme-import/extract-theme-tokens (resolve)', () => {
  /** ルート bg-[#hex] ヒューリスティックは明示が無いときだけ採用 */
  it('uses root bg heuristic only when background is not explicit', () => {
    const html =
      '<div class="theme-demo bg-[#112233] flex min-h-screen flex-col"></div>';
    const overrides = extractThemeTokenOverrides({
      slug: 'demo',
      parts: [{ fileLabel: 'layout', html }],
    });
    assert.equal(overrides.background, '#112233');
    assert.equal(overrides.accent, undefined);
  });

  /** 明示 background はヒューリスティックより優先 */
  it('prefers explicit background over heuristic', () => {
    const html = `<div class="theme-demo bg-[#112233] flex min-h-screen flex-col">
      <span data-shocotte-token="background" data-shocotte-value="#ffffff"></span>
    </div>`;
    const overrides = extractThemeTokenOverrides({
      slug: 'demo',
      parts: [{ fileLabel: 'layout', html }],
    });
    assert.equal(overrides.background, '#ffffff');
  });

  /** font-sans は非空文字列を受理する */
  it('accepts font-sans token values', () => {
    assert.equal(
      isValidShocotteTokenValue('font-sans', 'Georgia, serif'),
      true,
    );
    assert.equal(isValidShocotteTokenValue('accent', 'blue'), false);
  });

  /** 未指定トークンは default にフォールバック */
  it('resolves defaults for unspecified tokens', () => {
    const resolved = resolveThemeTokenValues({ accent: '#a855f7' });
    assert.equal(resolved.accent, '#a855f7');
    assert.equal(resolved.background, '#ffffff');
  });

  /** ヒューリスティック抽出単体 */
  it('extracts heuristic background from root class', () => {
    const html =
      '<div class="theme-demo bg-[#445566] flex min-h-screen flex-col"></div>';
    assert.equal(extractHeuristicBackgroundFromHtml(html, 'demo'), '#445566');
  });
});
