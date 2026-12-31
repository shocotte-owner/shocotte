import { buildPageFormSubmitPayload } from '@/components/admin/page-form/pageFormHelpers';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { EMPTY_PAGE_FORM } from '@/components/admin/page-form/pageFormTypes';
import {
  PAGE_TRANSLATABLE_WIRE_KEYS,
  wireRecordToTranslatableMaps,
} from '@/lib/translatableContent';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** 送信ペイロード用の最小フォーム値 */
function values(overrides: Partial<PageFormValues> = {}): PageFormValues {
  return {
    ...EMPTY_PAGE_FORM,
    formParts: [],
    title: 'List',
    slug: 'news',
    pageType: 'articles',
    ...overrides,
  };
}

describe('pageFormHelpers articles filters', () => {
  /** 親一覧は filter を常に null にする */
  it('clears filters for articles parent page', () => {
    const maps = wireRecordToTranslatableMaps(
      {},
      PAGE_TRANSLATABLE_WIRE_KEYS,
      'ja',
    );
    const payload = buildPageFormSubmitPayload({
      values: values({
        slug: 'articles',
        filterCategoryId: 3,
        filterTagId: 4,
      }),
      translatableMaps: maps,
      i18nEnabled: false,
      primaryLocale: 'ja',
      formParts: [],
    });

    assert.equal(payload.filterCategoryId, null);
    assert.equal(payload.filterTagId, null);
  });

  /** ハブは filter を残す */
  it('keeps filters for articles hub', () => {
    const maps = wireRecordToTranslatableMaps(
      {},
      PAGE_TRANSLATABLE_WIRE_KEYS,
      'ja',
    );
    const payload = buildPageFormSubmitPayload({
      values: values({
        slug: 'news',
        filterCategoryId: 3,
        filterTagId: null,
      }),
      translatableMaps: maps,
      i18nEnabled: false,
      primaryLocale: 'ja',
      formParts: [],
    });

    assert.equal(payload.filterCategoryId, 3);
    assert.equal(payload.filterTagId, null);
  });
});
