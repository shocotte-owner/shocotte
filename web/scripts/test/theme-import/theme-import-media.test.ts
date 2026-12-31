/**
 * テーマ取込 media の存在確認・パス検証
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  assertThemeImportMediaFilesExist,
  isThemeImportMediaRelativePath,
} from '../../theme-import/theme-import-media';

describe('theme-import/theme-import-media', () => {
  /** media/file.ext だけ合法（拡張子も制限） */
  it('accepts only media/ relative paths with allowed extensions', () => {
    assert.equal(isThemeImportMediaRelativePath('media/hero.png'), true);
    assert.equal(isThemeImportMediaRelativePath('media/brand.woff2'), true);
    assert.equal(isThemeImportMediaRelativePath('hero.png'), false);
    assert.equal(isThemeImportMediaRelativePath('media/../x.png'), false);
    assert.equal(isThemeImportMediaRelativePath('media/sub/x.png'), false);
    assert.equal(isThemeImportMediaRelativePath('media/evil.js'), false);
    assert.equal(isThemeImportMediaRelativePath('media/x.html'), false);
  });

  /** 宣言どおりのファイルが無いと失敗する */
  it('asserts declared media files exist under input dir', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-theme-media-'));
    try {
      const inputDir = join(root, 'parts');
      mkdirSync(join(inputDir, 'media'), { recursive: true });
      writeFileSync(join(inputDir, 'media', 'hero.png'), 'PNG');

      assert.doesNotThrow(() => {
        assertThemeImportMediaFilesExist(inputDir, ['media/hero.png']);
      });

      assert.throws(() => {
        assertThemeImportMediaFilesExist(inputDir, ['media/missing.png']);
      }, /Theme media file missing/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
