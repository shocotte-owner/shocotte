import {
  MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY,
  TRANSACTIONAL_MAIL_FOOTER_HTML_KEY,
} from '@/components/admin/mailSettingKeys';
import {
  encodeMailTextSettingValue,
  hasMailLocaleContent,
  parseMailTextMap,
  projectMailFields,
} from '@/lib/mailSettingsTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('mailSettingsTranslatable parse', () => {
  /** 単一言語 string を主言語マップへ読む */
  it('parseMailTextMap reads plain string', () => {
    const map = parseMailTextMap('Plain subject', 'ja');
    assert.deepEqual(map, { ja: 'Plain subject' });
  });

  /** locale マップ JSON を読む */
  it('parseMailTextMap reads locale map json', () => {
    const map = parseMailTextMap(
      JSON.stringify({ ja: '日本語件名', en: 'English subject' }),
      'ja',
    );
    assert.deepEqual(map, { ja: '日本語件名', en: 'English subject' });
  });
});

describe('mailSettingsTranslatable project and encode', () => {
  /** 編集中 locale の表示値を投影する */
  it('projectMailFields picks edit locale', () => {
    const maps = {
      [MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY]: {
        ja: '日本語件名',
        en: 'English subject',
      },
      [TRANSACTIONAL_MAIL_FOOTER_HTML_KEY]: {
        ja: '<p>ja</p>',
        en: '<p>en</p>',
      },
    };
    const enFields = projectMailFields(maps, '#0f766e', 'en');
    assert.equal(enFields.passwordResetSubject, 'English subject');
    assert.equal(enFields.sharedFooterHtml, '<p>en</p>');
  });

  /** i18n ON 時は locale マップ JSON を encode する */
  it('encodeMailTextSettingValue stores locale map when i18n enabled', () => {
    const encoded = encodeMailTextSettingValue(
      { ja: '日本語', en: 'English' },
      true,
      'ja',
    );
    assert.equal(encoded, JSON.stringify({ ja: '日本語', en: 'English' }));
  });

  /** i18n OFF でも非主言語を残す */
  it('encodeMailTextSettingValue keeps non-primary when i18n disabled', () => {
    const encoded = encodeMailTextSettingValue(
      { ja: '日本語', en: 'English' },
      false,
      'ja',
    );
    assert.equal(encoded, JSON.stringify({ ja: '日本語', en: 'English' }));
  });
});

describe('mailSettingsTranslatable hasMailLocaleContent', () => {
  /** 指定 locale に文面があるか判定する */
  it('hasMailLocaleContent detects filled locale', () => {
    const maps = {
      [MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY]: { ja: '件名', en: '' },
    };
    assert.equal(hasMailLocaleContent(maps, 'ja'), true);
    assert.equal(hasMailLocaleContent(maps, 'en'), false);
  });
});
