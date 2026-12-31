import {
  encodeMemberRegistrationLegalHtmlValue,
  hasMemberRegistrationLegalLocaleContent,
  hasMemberSettingsLocaleContent,
  memberRegistrationLegalBodyChanged,
  parseMemberRegistrationLegalTextMap,
  projectMemberRegistrationLegalHtmlFields,
} from '@/lib/memberRegistrationLegalTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('memberRegistrationLegalTranslatable parse', () => {
  /** 単一言語 string を主言語マップへ読む */
  it('parseMemberRegistrationLegalTextMap reads plain string', () => {
    const map = parseMemberRegistrationLegalTextMap('<p>Privacy</p>', 'ja');
    assert.deepEqual(map, { ja: '<p>Privacy</p>' });
  });

  /** locale マップ JSON を読む */
  it('parseMemberRegistrationLegalTextMap reads locale map json', () => {
    const map = parseMemberRegistrationLegalTextMap(
      JSON.stringify({ ja: '<p>日本語</p>', en: '<p>English</p>' }),
      'ja',
    );
    assert.deepEqual(map, { ja: '<p>日本語</p>', en: '<p>English</p>' });
  });
});

describe('memberRegistrationLegalTranslatable project and encode', () => {
  /** 編集中 locale の表示値を投影する */
  it('projectMemberRegistrationLegalHtmlFields picks edit locale', () => {
    const maps = {
      privacy: { ja: '<p>ja privacy</p>', en: '<p>en privacy</p>' },
      terms: { ja: '<p>ja terms</p>', en: '<p>en terms</p>' },
    };
    const enFields = projectMemberRegistrationLegalHtmlFields(maps, 'en');
    assert.equal(enFields.privacyHtml, '<p>en privacy</p>');
    assert.equal(enFields.termsHtml, '<p>en terms</p>');
  });

  /** i18n ON 時は locale マップ JSON を encode する */
  it('encodeMemberRegistrationLegalHtmlValue stores locale map when i18n enabled', () => {
    const encoded = encodeMemberRegistrationLegalHtmlValue(
      { ja: '<p>日本語</p>', en: '<p>English</p>' },
      true,
      'ja',
    );
    assert.equal(
      encoded,
      JSON.stringify({ ja: '<p>日本語</p>', en: '<p>English</p>' }),
    );
  });

  /** i18n OFF でも非主言語を残す */
  it('encodeMemberRegistrationLegalHtmlValue keeps non-primary when i18n disabled', () => {
    const encoded = encodeMemberRegistrationLegalHtmlValue(
      { ja: '<p>日本語</p>', en: '<p>English</p>' },
      false,
      'ja',
    );
    assert.equal(
      encoded,
      JSON.stringify({ ja: '<p>日本語</p>', en: '<p>English</p>' }),
    );
  });
});

describe('memberSettingsTranslatable maintenance', () => {
  /** encode 後の canonical 比較は規約 HTML だけを見る */
  it('memberRegistrationLegalBodyChanged ignores maintenance-only changes', () => {
    const baseline = {
      privacy: { ja: '<p>Privacy</p>' },
      terms: { ja: '<p>Terms</p>' },
    };
    const maintenanceOnly = {
      privacy: { ja: '<p>Privacy</p>' },
      terms: { ja: '<p>Terms</p>' },
      maintenance: { ja: 'メンテ中', en: 'Down' },
    };

    assert.equal(
      memberRegistrationLegalBodyChanged(maintenanceOnly, baseline, true, 'ja'),
      false,
    );
  });
});

describe('memberRegistrationLegalTranslatable body changed', () => {
  /** encode 後の canonical 比較で本文変更を検出する */
  it('memberRegistrationLegalBodyChanged compares encoded canonical maps', () => {
    const baseline = {
      privacy: { ja: '<p>Privacy</p>' },
      terms: { ja: '<p>Terms</p>' },
    };
    const unchanged = {
      privacy: { ja: '<p>Privacy</p>', en: '' },
      terms: { ja: '<p>Terms</p>' },
    };
    const changed = {
      privacy: { ja: '<p>New privacy</p>' },
      terms: { ja: '<p>Terms</p>' },
    };

    assert.equal(
      memberRegistrationLegalBodyChanged(unchanged, baseline, true, 'ja'),
      false,
    );
    assert.equal(
      memberRegistrationLegalBodyChanged(changed, baseline, true, 'ja'),
      true,
    );
  });
});

describe('memberSettingsTranslatable hasMemberSettingsLocaleContent', () => {
  /** メンテナンスメッセージだけでも locale 入力済みと判定する */
  it('hasMemberSettingsLocaleContent includes maintenance message', () => {
    const maps = {
      privacy: {},
      terms: {},
      maintenance: { ja: 'メンテ中' },
    };
    assert.equal(hasMemberSettingsLocaleContent(maps, 'ja'), true);
    assert.equal(hasMemberSettingsLocaleContent(maps, 'en'), false);
  });
});

describe('memberRegistrationLegalTranslatable hasMemberRegistrationLegalLocaleContent', () => {
  /** 指定 locale に規約 HTML があるか判定する */
  it('hasMemberRegistrationLegalLocaleContent detects filled locale', () => {
    const maps = {
      privacy: { ja: '<p>Privacy</p>', en: '' },
      terms: { ja: '', en: '' },
    };
    assert.equal(hasMemberRegistrationLegalLocaleContent(maps, 'ja'), true);
    assert.equal(hasMemberRegistrationLegalLocaleContent(maps, 'en'), false);
  });
});
