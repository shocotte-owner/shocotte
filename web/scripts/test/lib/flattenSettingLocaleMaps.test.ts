import { flattenSettingValueToPrimaryLocale } from '@/lib/flattenSettingLocaleMaps';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('flattenSettingValueToPrimaryLocale', () => {
  /** ルートが locale マップなら主言語の文字列にする */
  it('collapses a root locale map to the primary string', () => {
    assert.equal(
      flattenSettingValueToPrimaryLocale(
        JSON.stringify({ ja: '件名', en: 'Subject' }),
        'ja',
      ),
      '件名',
    );
  });

  /** 主言語が空なら ja、それも無ければ先頭値 */
  it('falls back to ja then the first map value', () => {
    assert.equal(
      flattenSettingValueToPrimaryLocale(
        JSON.stringify({ en: 'Subject' }),
        'ja',
      ),
      'Subject',
    );
  });

  /** top_sections の bodyHtml マップだけ落とし、配列構造は残す */
  it('flattens nested bodyHtml maps inside top sections JSON', () => {
    const raw = JSON.stringify([
      {
        id: 'demo-html',
        type: 'html',
        bodyHtml: { ja: '<h1>見出し</h1>', en: '<h1>Heading</h1>' },
      },
      { id: 'demo-articles', type: 'articles' },
    ]);

    assert.equal(
      flattenSettingValueToPrimaryLocale(raw, 'ja'),
      JSON.stringify([
        {
          id: 'demo-html',
          type: 'html',
          bodyHtml: '<h1>見出し</h1>',
        },
        { id: 'demo-articles', type: 'articles' },
      ]),
    );
  });

  /** type / id だけのオブジェクトは locale マップにしない */
  it('does not treat section objects as locale maps', () => {
    const raw = JSON.stringify({ id: 'demo-html', type: 'html' });
    assert.equal(flattenSettingValueToPrimaryLocale(raw, 'ja'), raw);
  });

  /** JSON でない値はそのまま */
  it('leaves non-JSON strings unchanged', () => {
    assert.equal(
      flattenSettingValueToPrimaryLocale('journal', 'ja'),
      'journal',
    );
  });
});
