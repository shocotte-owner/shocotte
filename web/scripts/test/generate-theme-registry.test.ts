import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

import {
  buildCatalogSource,
  buildI18nLoadersSource,
  buildLoadersSource,
  formatGeneratedRegistrySource,
} from '../generate-theme-registry';

describe('generate-theme-registry', () => {
  /** catalog 生成物に slug union とメタ情報を含める */
  it('buildCatalogSource emits slug union and catalog entries', () => {
    const source = buildCatalogSource(['default', 'journal'], {
      default: {
        name: 'Default',
        description: 'desc',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
      },
      journal: {
        name: 'Journal',
        description: 'journal desc',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
      },
    });

    assert.match(
      source,
      /export type RegisteredThemeSlug = 'default' \| 'journal';/,
    );
    assert.match(source, /default: \{\n\s+name: 'Default',/);
    assert.doesNotMatch(source, /import\('@\/themes/);
  });

  /** 生成直後の Prettier が make check と同じ配列改行に揃える */
  it('formatGeneratedRegistrySource breaks REGISTERED_THEME_SLUGS across lines', async () => {
    const source = buildCatalogSource(['default', 'journal'], {
      default: {
        name: 'Default',
        description: 'desc',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
      },
      journal: {
        name: 'Journal',
        description: 'journal desc',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
      },
    });

    const formatted = await formatGeneratedRegistrySource(
      'registry.catalog.generated.ts',
      source,
    );

    assert.match(formatted, /REGISTERED_THEME_SLUGS = \[\n/);
    assert.doesNotMatch(
      formatted,
      /REGISTERED_THEME_SLUGS = \['default', 'journal']/,
    );
  });

  /** loaders は全テーマをビルド対象にする静的 import を生成する */
  it('buildLoadersSource emits a static loader for every slug', () => {
    const source = buildLoadersSource(['default', 'custom-theme']);

    assert.match(source, /Promise<ThemePackage>/);
    assert.match(source, /default: \(\) => import\('@\/themes\/default'\)/);
    assert.match(
      source,
      /'custom-theme': \(\) => import\('@\/themes\/custom-theme'\)/,
    );
    assert.match(source, /const loaders:/);
    assert.doesNotMatch(source, /@\/themes\/\$\{slug}/);
  });

  /** 翻訳辞書loadersも全テーマの静的 import を生成する */
  it('buildI18nLoadersSource emits a static dictionary loader for every slug', () => {
    const source = buildI18nLoadersSource(['default', 'custom-theme']);

    assert.match(
      source,
      /default: \(\) => import\('@\/themes\/default\/theme\\.i18n\\.json'\)/,
    );
    assert.match(
      source,
      /'custom-theme': \(\) => import\('@\/themes\/custom-theme\/theme\\.i18n\\.json'\)/,
    );
    assert.doesNotMatch(source, /@\/themes\/\$\{slug}/);
  });

  /** 実行時コードへテーマslugの動的 import を再導入しない */
  it('runtime theme loaders contain no slug template imports', () => {
    const webRoot = resolve(import.meta.dirname, '../..');
    const runtimeLoaders = [
      'src/themes/_shared/loadThemePackage.server.ts',
      'src/lib/themeI18nLoad.ts',
    ];

    for (const relativePath of runtimeLoaders) {
      const source = readFileSync(resolve(webRoot, relativePath), 'utf8');
      assert.doesNotMatch(source, /import\(`@\/themes\/\$\{/, relativePath);
    }
  });
});
