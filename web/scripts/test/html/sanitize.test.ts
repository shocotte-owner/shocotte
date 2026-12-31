import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import DOMPurify from 'isomorphic-dompurify';

import {
  HTML_PURIFY_CONFIG,
  normalizeEscapedHtmlSource,
  postProcessSanitizedHtml,
} from '@/lib/html/sanitize.shared';

/**
 * 公開 sanitize と同じ DOMPurify 設定を通す
 *
 * @param html 入力 HTML
 */
function purifyWithSharedConfig(html: string): string {
  return postProcessSanitizedHtml(
    DOMPurify.sanitize(normalizeEscapedHtmlSource(html), HTML_PURIFY_CONFIG),
  );
}

describe('html/sanitize — escaped HTML source', () => {
  /** HTML ソースをビジュアルエディタへ貼った既存値もタグとして表示する */
  it('restores escaped tags wrapped by editor paragraphs', () => {
    const out = purifyWithSharedConfig(
      '<p>&lt;h2&gt;Heading&lt;/h2&gt;</p><p>&lt;p&gt;Body&lt;/p&gt;</p>',
    );
    assert.match(out, /<h2>Heading<\/h2>/);
    assert.match(out, /<p>Body<\/p>/);
    assert.doesNotMatch(out, /&lt;(?:h2|p)&gt;/);
  });

  /** 復元後も危険なタグ・属性は DOMPurify が除去する */
  it('sanitizes restored source before rendering', () => {
    const out = purifyWithSharedConfig(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p><p>&lt;a href="javascript:alert(2)"&gt;link&lt;/a&gt;</p>',
    );
    assert.doesNotMatch(out, /script/i);
    assert.doesNotMatch(out, /javascript:/i);
    assert.match(out, />link<\/a>/);
  });

  /** 通常テキストの比較記号は HTML と誤認しない */
  it('keeps ordinary escaped comparison text unchanged', () => {
    assert.equal(normalizeEscapedHtmlSource('1 &lt; 2'), '1 &lt; 2');
  });
});

describe('html/sanitize — svg', () => {
  /** 部品のインライン SVG は残る。無いとカード内アイコン枠だけ残る */
  it('keeps svg path icons with class and viewBox', () => {
    const html = `<div class="h-12 w-12">
      <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 18.75" />
      </svg>
    </div>`;
    const out = purifyWithSharedConfig(html);
    assert.match(out, /<svg\b/);
    assert.match(out, /<path\b/);
    assert.match(out, /class="h-6 w-6"/);
    assert.match(out, /viewBox="0 0 24 24"/);
    assert.match(out, /stroke="currentColor"/);
    assert.match(out, /d="M9 18.75"/);
  });

  /** script が残ったら fail */
  it('strips script nested in svg', () => {
    const out = purifyWithSharedConfig(
      '<svg><script>alert(1)</script><path d="M1 1" /></svg>',
    );
    assert.doesNotMatch(out, /<script/i);
    assert.doesNotMatch(out, /alert\(1\)/);
    assert.match(out, /<svg\b/);
  });

  /** foreignObject が残ったら fail */
  it('strips foreignObject', () => {
    const out = purifyWithSharedConfig(
      '<svg><foreignObject width="100" height="100"><body>x</body></foreignObject></svg>',
    );
    assert.doesNotMatch(out, /foreignObject/i);
  });

  /** イベント属性が残ったら fail */
  it('strips svg event handlers', () => {
    const out = purifyWithSharedConfig(
      '<svg onclick="alert(1)"><path d="M1 1" /></svg>',
    );
    assert.doesNotMatch(out, /onclick/i);
    assert.doesNotMatch(out, /alert\(1\)/);
  });

  /** 外部 xlink が残ったら fail */
  it('strips external xlink href', () => {
    const out = purifyWithSharedConfig(
      '<svg><use xlink:href="https://evil.example/icon.svg#a"></use></svg>',
    );
    assert.doesNotMatch(out, /evil\.example/);
    assert.doesNotMatch(out, /xlink:href/i);
  });
});

describe('html/sanitize — iframe', () => {
  /** 空の非 YouTube iframe は除去する */
  it('strips empty non-youtube iframe', () => {
    const out = purifyWithSharedConfig(
      '<p>x</p><iframe src="https://example.invalid/"></iframe>',
    );
    assert.doesNotMatch(out, /iframe/i);
    assert.doesNotMatch(out, /example\.invalid/);
    assert.match(out, /<p>x<\/p>/);
  });

  /**
   * 本文付きでも URL を検証する（空 iframe だけ除去していた回帰）
   */
  it('strips non-youtube iframe even when it has fallback body', () => {
    const out = purifyWithSharedConfig(
      '<iframe src="https://example.invalid/">fallback</iframe>',
    );
    assert.doesNotMatch(out, /iframe/i);
    assert.doesNotMatch(out, /example\.invalid/);
    assert.doesNotMatch(out, /fallback/);
  });

  /** YouTube embed は残す */
  it('keeps youtube embed iframe', () => {
    const out = purifyWithSharedConfig(
      '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="t"></iframe>',
    );
    assert.match(out, /<iframe\b/i);
    assert.match(out, /youtube\.com\/embed\//);
  });

  /** YouTube で子テキストがあっても残す */
  it('keeps youtube iframe when it has inner text', () => {
    const out = purifyWithSharedConfig(
      '<iframe src="https://www.youtube-nocookie.com/embed/abc123">watch</iframe>',
    );
    assert.match(out, /<iframe\b/i);
    assert.match(out, /youtube-nocookie\.com\/embed\//);
  });

  /** src 無し iframe は除去する */
  it('strips iframe without src', () => {
    const out = purifyWithSharedConfig('<iframe title="x"></iframe>');
    assert.doesNotMatch(out, /iframe/i);
  });
});
