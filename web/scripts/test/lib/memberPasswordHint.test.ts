import en from '@/lib/locales/public/en.json';
import ja from '@/lib/locales/public/ja.json';
import {
  memberPasswordHint,
  memberPasswordNewLabel,
  memberPasswordRequirementsText,
} from '@/lib/memberPasswordHint';
import { makePublicTranslate } from '@/lib/publicI18nHelpers';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const baseSettings: SiteSettings = {
  memberPasswordMinLength: '8',
  memberPasswordRequireLetter: '1',
  memberPasswordRequireNumber: '0',
  memberPasswordRequireSymbol: '0',
};

describe('memberPasswordHint', () => {
  /** ja 要件を連結する */
  it('builds Japanese requirements text', () => {
    const t = makePublicTranslate(ja as Record<string, unknown>);
    const text = memberPasswordRequirementsText(baseSettings, t);
    assert.match(text, /8文字以上/);
    assert.match(text, /英字を含む/);
  });

  /** en 要件を連結する */
  it('builds English requirements text', () => {
    const t = makePublicTranslate(en as Record<string, unknown>);
    const text = memberPasswordRequirementsText(baseSettings, t);
    assert.match(text, /At least 8 characters/);
    assert.match(text, /Include a letter/);
  });

  /** ラベルに要件を埋め込む */
  it('wraps requirements in password label', () => {
    const t = makePublicTranslate(ja as Record<string, unknown>);
    assert.match(memberPasswordHint(baseSettings, t), /^パスワード（/);
    assert.match(
      memberPasswordNewLabel(baseSettings, t),
      /^新しいパスワード（/,
    );
  });
});
