import { apiGet } from '@/lib/browserClient';
import {
  wireToTaxonomyOption,
  type TaxonomyOption,
  type TaxonomyTermWire,
} from '@/lib/taxonomyTranslatable';
import { useEffect, useState } from 'react';
import type { PageFormValues } from './pageFormTypes';

/** 記事一覧型のときカテゴリ・タグ選択肢を読み込む */
export function usePageFormTaxonomy(
  pageType: PageFormValues['pageType'],
  primaryLocale: string,
): { categories: TaxonomyOption[]; tags: TaxonomyOption[] } {
  const [categories, setCategories] = useState<TaxonomyOption[]>([]);
  const [tags, setTags] = useState<TaxonomyOption[]>([]);

  useEffect(() => {
    if (pageType !== 'articles') {
      return;
    }

    apiGet<{ categories: TaxonomyTermWire[]; tags: TaxonomyTermWire[] }>(
      '/admin/taxonomy',
    ).then((data) => {
      setCategories(
        data.categories.map((term) =>
          wireToTaxonomyOption(term, primaryLocale),
        ),
      );
      setTags(
        data.tags.map((term) => wireToTaxonomyOption(term, primaryLocale)),
      );
    });
  }, [pageType, primaryLocale]);

  return { categories, tags };
}
