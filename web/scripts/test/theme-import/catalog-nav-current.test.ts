import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LAYOUT_SHELL_HTML_CONSTRAINTS } from '../../theme-import/catalog';

describe('theme-import/catalog — nav current', () => {
  /** nav カレントは公開が aria-current を付け、色はデザイン指示があれば変わる */
  it('tells authors nav current color is opt-in aria current variant', () => {
    assert.ok(
      LAYOUT_SHELL_HTML_CONSTRAINTS.some((text) =>
        text.includes('aria-current="page"'),
      ),
    );
    assert.ok(
      LAYOUT_SHELL_HTML_CONSTRAINTS.some((text) =>
        text.includes('aria-[current=page]:'),
      ),
    );
    assert.ok(
      LAYOUT_SHELL_HTML_CONSTRAINTS.some((text) =>
        text.includes('書かなければ色は変わらない'),
      ),
    );
    assert.equal(
      LAYOUT_SHELL_HTML_CONSTRAINTS.some((text) => /v[0-9]/.test(text)),
      false,
    );
  });
});
