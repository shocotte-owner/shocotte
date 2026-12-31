import { EMPTY_ARTICLE_FORM } from '@/components/admin/article-form/articleFormTypes';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { EMPTY_PAGE_FORM } from '@/components/admin/page-form/pageFormTypes';
import { isPreviewDraftId } from '@/lib/themePreview/draftId';
import {
  putPreviewDraft,
  readPreviewDraft,
} from '@/lib/themePreview/draftStore';
import { canOpenThemePreview } from '@/lib/themePreview/guard';
import { mapArticleFormToPreview } from '@/lib/themePreview/mapArticleFormToPreview';
import { mapPageFormToPreview } from '@/lib/themePreview/mapPageFormToPreview';
import { primaryTaxonomyLabel } from '@/lib/themePreview/primaryTaxonomyLabel';
import { shouldSubmitPublicForm } from '@/lib/themePreview/shouldSubmitPublicForm';
import type { Session } from '@/lib/types';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/** テスト用セッション */
function sessionWith(
  canAccessBackend: boolean,
  abilities: Session['abilities'],
): Session {
  return {
    user: {
      id: 1,
      name: 'Test',
      email: 'test@example.com',
      role: canAccessBackend ? 'editor' : 'customer',
      canAccessBackend,
    },
    abilities,
  };
}

/** 固定ページフォームの最小値 */
function pageValues(overrides: Partial<PageFormValues> = {}): PageFormValues {
  return {
    ...EMPTY_PAGE_FORM,
    title: 'About',
    slug: 'about',
    body: '<p>Hello</p>',
    formParts: [],
    ...overrides,
  };
}

describe('themePreview/guard', () => {
  /** 未ログインは拒否する */
  it('denies when user cannot access backend', () => {
    assert.equal(
      canOpenThemePreview(
        sessionWith(false, ['articles.manage']),
        'articles.manage',
      ),
      false,
    );
  });

  /** ability 不足は拒否する */
  it('denies when required ability is missing', () => {
    assert.equal(
      canOpenThemePreview(
        sessionWith(true, ['pages.manage']),
        'articles.manage',
      ),
      false,
    );
  });

  /** バックエンド + ability があれば許可する */
  it('allows backend user with matching ability', () => {
    assert.equal(
      canOpenThemePreview(
        sessionWith(true, ['articles.manage']),
        'articles.manage',
      ),
      true,
    );
  });
});

describe('themePreview/draftId', () => {
  /** UUID v4 以外は拒否する */
  it('rejects non v4 identifiers', () => {
    assert.equal(isPreviewDraftId(''), false);
    assert.equal(isPreviewDraftId('../etc/passwd'), false);
    assert.equal(isPreviewDraftId('not-a-uuid'), false);
  });
});

describe('themePreview/mapArticleFormToPreview', () => {
  /** 空の抜粋・SEO・公開日時は null にする */
  it('maps blank optional fields to null', () => {
    const article = mapArticleFormToPreview(
      {
        ...EMPTY_ARTICLE_FORM,
        title: '  Hello  ',
        slug: 'hello',
        excerpt: '  ',
        metaTitle: '',
        publishedAt: '',
      },
      'News',
      'Release',
    );

    assert.equal(article.title, 'Hello');
    assert.equal(article.excerpt, null);
    assert.equal(article.publishedAt, null);
    assert.equal(article.metaTitle, null);
    assert.equal(article.categoryLabel, 'News');
    assert.equal(article.tagLabel, 'Release');
  });
});

describe('themePreview/mapPageFormToPreview', () => {
  /** form は公開フォーム props に写す */
  it('maps form pages to form preview', () => {
    const mapped = mapPageFormToPreview(
      pageValues({
        pageType: 'form',
        title: 'Contact',
        slug: 'contact',
        successMessage: 'Thanks',
        formParts: [
          {
            fieldKey: 'name',
            partType: 'input_text',
            label: 'お名前',
            required: true,
            options: null,
          },
        ],
      }),
    );
    assert.equal(mapped.kind, 'form');
    if (mapped.kind === 'form') {
      assert.equal(mapped.form.title, 'Contact');
      assert.equal(mapped.form.slug, 'contact');
      assert.equal(mapped.form.parts.length, 1);
      assert.equal(mapped.form.parts[0]?.label, 'お名前');
      assert.equal(mapped.form.parts[0]?.fieldKey, 'name');
    }
  });

  /** locale マップのラベルは 1 値にする */
  it('flattens locale-map labels on form parts', () => {
    const mapped = mapPageFormToPreview(
      pageValues({
        pageType: 'form',
        formParts: [
          {
            fieldKey: 'kind',
            partType: 'radio',
            label: { ja: '種別', en: 'Kind' },
            required: false,
            options: { ja: ['A', 'B'], en: ['A', 'B'] },
          },
        ],
      }),
    );
    assert.equal(mapped.kind, 'form');
    if (mapped.kind === 'form') {
      assert.equal(mapped.form.parts[0]?.label, '種別');
      assert.deepEqual(mapped.form.parts[0]?.options, ['A', 'B']);
    }
  });

  /** normal は static に写す */
  it('maps normal pages to static preview', () => {
    const mapped = mapPageFormToPreview(pageValues());
    assert.equal(mapped?.kind, 'static');
    if (mapped?.kind === 'static') {
      assert.equal(mapped.page.title, 'About');
      assert.equal(mapped.page.publishedAt, null);
    }
  });

  /** articles は hub に写す */
  it('maps articles pages to hub preview', () => {
    const mapped = mapPageFormToPreview(
      pageValues({ pageType: 'articles', title: 'News', slug: 'news' }),
    );
    assert.equal(mapped?.kind, 'hub');
    if (mapped?.kind === 'hub') {
      assert.equal(mapped.slug, 'news');
      assert.equal(mapped.title, 'News');
    }
  });
});

describe('themePreview/shouldSubmitPublicForm', () => {
  /** プレビューでは実送信しない */
  it('blocks submit inside theme preview', () => {
    assert.equal(shouldSubmitPublicForm(true), false);
  });

  /** 公開面では送信する */
  it('allows submit on the public site', () => {
    assert.equal(shouldSubmitPublicForm(false), true);
  });
});

describe('themePreview/primaryTaxonomyLabel', () => {
  /** 複数は名前昇順の先頭 */
  it('returns first name in locale sort order', () => {
    assert.equal(
      primaryTaxonomyLabel(
        [2, 1],
        [
          { id: 1, nameMap: { ja: 'Zebra' } },
          { id: 2, nameMap: { ja: 'Alpha' } },
        ],
        'ja',
        'ja',
      ),
      'Alpha',
    );
  });

  /** 未選択は空文字 */
  it('returns empty string when none selected', () => {
    assert.equal(
      primaryTaxonomyLabel(
        [],
        [{ id: 1, nameMap: { ja: 'Alpha' } }],
        'ja',
        'ja',
      ),
      '',
    );
  });

  /** 編集 locale で名称を解決する */
  it('resolves label by edit locale', () => {
    assert.equal(
      primaryTaxonomyLabel(
        [1],
        [{ id: 1, nameMap: { ja: '日本語', en: 'English' } }],
        'en',
        'ja',
      ),
      'English',
    );
  });
});

describe('themePreview/draftStore', () => {
  /** 保存した記事下書きを読める */
  it('round-trips an article draft', async () => {
    const id = await putPreviewDraft({
      kind: 'article',
      values: { ...EMPTY_ARTICLE_FORM, title: 'Draft' },
      categoryLabel: 'News',
      tagLabel: 'Release',
    });

    const read = await readPreviewDraft(id, 'article');
    assert.equal(read?.values.title, 'Draft');
    assert.equal(read?.categoryLabel, 'News');
    assert.equal(read?.tagLabel, 'Release');
  });

  /** 保存した TOP 下書きを読める */
  it('round-trips a top draft', async () => {
    const id = await putPreviewDraft({
      kind: 'top',
      values: {
        display: 'sections',
        pageSlug: '',
        sections: [{ id: 'h1', type: 'html', bodyHtml: '<p>Draft</p>' }],
        metaTitle: 'Meta',
        metaDescription: '',
      },
    });

    const read = await readPreviewDraft(id, 'top');
    assert.equal(read?.values.metaTitle, 'Meta');
    assert.equal(read?.values.sections[0]?.type, 'html');
  });

  /** 種類が違う下書きは null */
  it('returns null when kind does not match', async () => {
    const id = await putPreviewDraft({
      kind: 'article',
      values: EMPTY_ARTICLE_FORM,
      categoryLabel: '',
      tagLabel: '',
    });

    assert.equal(await readPreviewDraft(id, 'page'), null);
  });

  /** 不正 ID は null（パストラバーサルしない） */
  it('returns null for invalid draft ids', async () => {
    assert.equal(await readPreviewDraft('../secret', 'article'), null);
    assert.equal(await readPreviewDraft('', 'article'), null);
  });

  /** 期限切れは null */
  it('returns null for expired drafts', async () => {
    const draftId = randomUUID();
    const dir = join(tmpdir(), 'shocotte-theme-preview');
    await mkdir(dir, { recursive: true });
    await writeFile(
      join(dir, `${draftId}.json`),
      JSON.stringify({
        kind: 'article',
        values: EMPTY_ARTICLE_FORM,
        categoryLabel: '',
        tagLabel: '',
        expiresAt: Date.now() - 1,
      }),
      'utf8',
    );

    assert.equal(await readPreviewDraft(draftId, 'article'), null);
  });
});
