import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendThemeTokensCss,
  tokensAppendViolationCode,
} from '../../theme-import/emit-theme-package-helpers';

describe('theme-import/tokens.append.css', () => {
  /** .theme-default を slug へ置換して末尾へ足す */
  it('appends scoped rules onto tokens.css', () => {
    const css = appendThemeTokensCss(
      '.theme-demo { color: red; }\n',
      'demo',
      '.theme-default .prose-theme h3 { font-size: 1rem; }\n',
    );

    assert.match(css, /\.theme-demo \{ color: red; \}/);
    assert.match(css, /\.theme-demo \.prose-theme h3 \{ font-size: 1rem; \}/);
    assert.doesNotMatch(css, /\.theme-default/);
  });

  /** 空の追加は tokens.css を変えない */
  it('leaves tokens.css unchanged when the appendix is empty', () => {
    const base = '.theme-demo { color: red; }\n';
    assert.equal(appendThemeTokensCss(base, 'demo', '  \n'), base);
    assert.equal(tokensAppendViolationCode('  \n'), null);
  });

  /** スコープ無し・@import・NUL は拒否する */
  it('rejects an appendix that is not scoped to .theme-default', () => {
    assert.equal(
      tokensAppendViolationCode('.prose-theme h3 { font-size: 1rem; }'),
      'tokens_append.unscoped',
    );
    assert.equal(
      tokensAppendViolationCode(
        '@import url("https://example.test/a.css");\n.theme-default {}',
      ),
      'tokens_append.import',
    );
    assert.equal(
      tokensAppendViolationCode('.theme-default {}\0'),
      'tokens_append.binary',
    );
  });
});
