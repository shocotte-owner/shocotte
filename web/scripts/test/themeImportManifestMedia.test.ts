import {
  deriveThemeImportFileSelection,
  filterThemeImportPartFiles,
  isThemeImportFolderRelativePath,
  THEME_IMPORT_MAX_FOLDER_FILES,
} from '@/lib/themeImportForm';
import {
  listMissingThemeImportMediaPaths,
  themeImportPartUploadFileName,
} from '@/lib/themeImportManifest';
import { themeImportSvgContainsScript } from '@/lib/themeImportMediaPath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * webkitRelativePath 付き File を作る
 *
 * @param name ファイル名
 * @param relative フォルダ選択時の相対パス
 * @param body 内容
 */
function fileWithRelativePath(
  name: string,
  relative: string,
  body: string,
): File {
  const file = new File([body], name);
  Object.defineProperty(file, 'webkitRelativePath', {
    value: relative,
  });

  return file;
}

describe('themeImportManifest media selection', () => {
  /** 親フォルダのファイルだけだと media が欠ける */
  it('reports media missing when only parent-folder files are selected', () => {
    const files = [
      new File(['{}'], 'theme.import.meta.json'),
      new File(['<html lang=""></html>'], 'layout.shell.html'),
    ];
    const missing = listMissingThemeImportMediaPaths(files, [
      'media/folio-hero.png',
    ]);

    assert.deepEqual(missing, ['media/folio-hero.png']);
  });

  /** フォルダ選択の webkitRelativePath から media/ を復元する */
  it('accepts media from folder webkitRelativePath', () => {
    const file = fileWithRelativePath(
      'folio-hero.png',
      'folio/media/folio-hero.png',
      'PNG',
    );
    assert.equal(
      themeImportPartUploadFileName(file, ['media/folio-hero.png']),
      'media/folio-hero.png',
    );
    assert.deepEqual(
      listMissingThemeImportMediaPaths([file], ['media/folio-hero.png']),
      [],
    );
  });

  /** フォルダ選択のゴミファイル・深い階層を除外する */
  it('filters non-part files and deep paths from directory selection', () => {
    const files = filterThemeImportPartFiles([
      fileWithRelativePath(
        'theme.import.meta.json',
        'folio/theme.import.meta.json',
        '{}',
      ),
      fileWithRelativePath(
        'layout.shell.html',
        'folio/layout.shell.html',
        '<html lang=""></html>',
      ),
      fileWithRelativePath(
        'folio-hero.png',
        'folio/media/folio-hero.png',
        'PNG',
      ),
      fileWithRelativePath('nested.png', 'folio/media/sub/nested.png', 'PNG'),
      fileWithRelativePath(
        'page.home.html',
        'folio/extra/page.home.html',
        '<html lang=""></html>',
      ),
      fileWithRelativePath('evil.js', 'folio/media/evil.js', 'alert(1)'),
      fileWithRelativePath('.DS_Store', 'folio/.DS_Store', 'x'),
      fileWithRelativePath('notes.txt', 'folio/notes.txt', 'x'),
      fileWithRelativePath('preview-top.png', 'folio/preview-top.png', 'PNG'),
    ]);

    assert.equal(files.length, 4);
    assert.ok(files.some((file) => file.name === 'folio-hero.png'));
    assert.ok(files.some((file) => file.name === 'preview-top.png'));
    assert.ok(!files.some((file) => file.name === 'evil.js'));
    assert.ok(!files.some((file) => file.name === 'nested.png'));
  });
});

describe('themeImportForm folder limits', () => {
  /** 除外件数と上限を導出する */
  it('reports excluded count and rejects oversized folders', () => {
    const selection = deriveThemeImportFileSelection([
      fileWithRelativePath(
        'theme.import.meta.json',
        'folio/theme.import.meta.json',
        '{}',
      ),
      fileWithRelativePath(
        'layout.shell.html',
        'folio/layout.shell.html',
        '<html lang=""></html>',
      ),
      fileWithRelativePath('notes.txt', 'folio/notes.txt', 'x'),
    ]);
    assert.equal(selection.selectedFiles.length, 2);
    assert.equal(selection.excludedCount, 1);
    assert.equal(selection.overLimit, false);

    const huge = Array.from({ length: THEME_IMPORT_MAX_FOLDER_FILES + 1 }, () =>
      fileWithRelativePath('x.txt', 'folio/x.txt', 'x'),
    );
    const over = deriveThemeImportFileSelection(huge);
    assert.equal(over.overLimit, true);
    assert.equal(over.selectedFiles.length, 0);
  });

  /** フォルダ相対パスの階層契約 */
  it('accepts theme root html/meta/preview-top and theme/media files', () => {
    assert.equal(
      isThemeImportFolderRelativePath('folio/layout.shell.html'),
      true,
    );
    assert.equal(
      isThemeImportFolderRelativePath('folio/preview-top.webp'),
      true,
    );
    assert.equal(
      isThemeImportFolderRelativePath('folio/tokens.append.css'),
      true,
    );
    assert.equal(isThemeImportFolderRelativePath('folio/media/hero.png'), true);
    assert.equal(
      isThemeImportFolderRelativePath('folio/media/sub/hero.png'),
      false,
    );
    assert.equal(
      isThemeImportFolderRelativePath('folio/extra/page.home.html'),
      false,
    );
  });

  /** SVG script 検出 */
  it('detects script inside svg markup', () => {
    assert.equal(
      themeImportSvgContainsScript(
        '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>',
      ),
      false,
    );
    assert.equal(
      themeImportSvgContainsScript('<svg><script>alert(1)</script></svg>'),
      true,
    );
  });
});
