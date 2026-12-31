import {
  articleFormInitialFromApi,
  isArticleTranslatableFormKey,
} from '@/components/admin/article-form/articleFormTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('articleFormTranslatable', () => {
  /** translatable フォームキーの判定 */
  it('isArticleTranslatableFormKey accepts content fields only', () => {
    assert.equal(isArticleTranslatableFormKey('title'), true);
    assert.equal(isArticleTranslatableFormKey('slug'), false);
  });

  /** API Wire から初期状態を組み立てる */
  it('articleFormInitialFromApi builds maps and primary locale strings', () => {
    const initial = articleFormInitialFromApi(
      {
        title: { ja: '日本語', en: 'English' },
        slug: 'slug',
        body: '本文',
        excerpt: null,
        status: 'draft',
        visibility: 'public',
        publishedAt: null,
        metaTitle: null,
        metaDescription: null,
      },
      { publishedAt: '', primaryLocale: 'ja' },
    );

    assert.equal(initial.values.title, '日本語');
    assert.deepEqual(initial.translatableMaps.title, {
      ja: '日本語',
      en: 'English',
    });
    assert.equal(initial.translatableMaps.body.ja, '本文');
  });
});
