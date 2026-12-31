import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatRegisteredThemeSlugList } from '@/lib/registeredThemesApi';

describe('registeredThemesApi', () => {
  /** 識別子一覧を表示用に整形する */
  it('formatRegisteredThemeSlugList joins slug and name', () => {
    const formatted = formatRegisteredThemeSlugList([
      {
        slug: 'default',
        name: 'Default',
        description: 'desc',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
        origin: 'builtin',
        previewTopUrl: null,
      },
      {
        slug: 'corp',
        name: 'Corp',
        description: 'corp',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
        origin: 'custom',
        previewTopUrl: null,
      },
    ]);

    assert.equal(formatted, 'default（Default）、corp（Corp）');
  });

  /** 空一覧は空文字 */
  it('formatRegisteredThemeSlugList returns empty for no themes', () => {
    assert.equal(formatRegisteredThemeSlugList([]), '');
  });
});
