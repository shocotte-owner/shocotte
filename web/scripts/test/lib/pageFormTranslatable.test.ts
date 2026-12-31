import {
  isPageTranslatableFormKey,
  pageFormInitialFromApi,
} from '@/components/admin/page-form/pageFormTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('pageFormTranslatable', () => {
  /** translatable フォームキーの判定 */
  it('isPageTranslatableFormKey accepts content fields only', () => {
    assert.equal(isPageTranslatableFormKey('title'), true);
    assert.equal(isPageTranslatableFormKey('slug'), false);
    assert.equal(isPageTranslatableFormKey('formParts'), false);
  });

  /** API Wire から初期状態を組み立てる */
  it('pageFormInitialFromApi builds maps and primary locale strings', () => {
    const initial = pageFormInitialFromApi(
      {
        title: { ja: '日本語', en: 'English' },
        slug: 'slug',
        body: '本文',
        pageType: 'form',
        status: 'draft',
        visibility: 'public',
        publishedAt: null,
        successMessage: { ja: '完了', en: 'Done' },
        formConfirmationEmailFooter: { ja: 'フッター' },
        metaTitle: null,
        metaDescription: null,
      },
      {
        publishedAt: '',
        primaryLocale: 'ja',
        formParts: [
          {
            fieldKey: 'email',
            partType: 'input_email',
            label: { ja: 'メール', en: 'Email' },
            required: true,
            options: null,
          },
        ],
      },
    );

    assert.equal(initial.values.title, '日本語');
    assert.equal(initial.values.successMessage, '完了');
    assert.equal(initial.values.formParts[0].label, 'メール');
    assert.equal(initial.formPartMaps?.email?.label.en, 'Email');
  });
});
