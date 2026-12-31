import {
  resolveAdminAppliedThemeSlug,
  resolveAdminThemeHighlightSlug,
  themeSelectionAfterDeletion,
} from '@/lib/resolveAdminThemeSelection';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const THEMES = [
  {
    slug: 'default',
    name: 'Default',
    description: '',
    coversMember: false,
    coversEc: false,
    version: '1.0.0',
    origin: 'builtin' as const,
    previewTopUrl: null,
  },
  {
    slug: 'corp',
    name: 'Corp',
    description: '',
    coversMember: false,
    coversEc: false,
    version: '1.0.0',
    origin: 'custom' as const,
    previewTopUrl: null,
  },
];

describe('resolveAdminThemeSelection', () => {
  /** 取り込み直後の slug は generated registry 外でも適用済みとして扱う */
  it('uses saved slug when it exists in runtime theme list', () => {
    assert.equal(resolveAdminAppliedThemeSlug('corp', THEMES), 'corp');
  });

  /** 一覧に無い保存値は default にフォールバックする */
  it('falls back when saved slug is missing from runtime list', () => {
    assert.equal(resolveAdminAppliedThemeSlug('missing', THEMES), 'default');
  });

  /** 保存値が一覧に無いときは missing を隠さない */
  it('flags saved slug missing instead of pretending default is saved', () => {
    const withoutCorp = THEMES.filter((theme) => theme.slug !== 'corp');
    const state = resolveAdminThemeHighlightSlug('corp', 'corp', withoutCorp);

    assert.equal(state.savedSlugMissing, true);
    assert.equal(state.savedSlug, 'corp');
    assert.equal(state.appliedSlug, 'default');
    assert.equal(state.dirty, false);
  });

  /** 保存済みの取り込みテーマをハイライトできる */
  it('highlights imported theme without requiring generated registry', () => {
    const state = resolveAdminThemeHighlightSlug('corp', 'corp', THEMES);

    assert.equal(state.dirty, false);
    assert.equal(state.highlightSlug, 'corp');
  });

  /** 削除した保存テーマは default に戻す */
  it('resets selection when the saved theme was deleted', () => {
    const next = themeSelectionAfterDeletion('corp', 'default', 'corp', false);

    assert.deepEqual(next, { formSlug: 'default', savedSlug: 'default' });
  });

  /** 削除対象でなければ選択を触らない */
  it('keeps selection when a different theme was deleted', () => {
    assert.equal(
      themeSelectionAfterDeletion('journal', 'corp', 'corp', false),
      null,
    );
  });

  /** 未保存のクリック選択をハイライトする */
  it('highlights unsaved form pick', () => {
    const state = resolveAdminThemeHighlightSlug('corp', 'default', THEMES);

    assert.equal(state.dirty, true);
    assert.equal(state.highlightSlug, 'corp');
  });
});
