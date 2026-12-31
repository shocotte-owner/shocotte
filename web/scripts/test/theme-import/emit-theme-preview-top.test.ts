import { resolveThemePreviewTopFileName } from '@/lib/themePreviewTop';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { copyThemePreviewTopIfPresent } from '../../theme-import/emit-theme-preview-top';

describe('theme preview-top', () => {
  /** webp を png / jpg より優先する */
  it('resolveThemePreviewTopFileName prefers webp', () => {
    const name = resolveThemePreviewTopFileName(
      (fileName) =>
        fileName === 'preview-top.webp' || fileName === 'preview-top.png',
    );
    assert.equal(name, 'preview-top.webp');
  });

  /** 入力に png があればテーマ dir へコピーする */
  it('copyThemePreviewTopIfPresent copies png when present', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-preview-top-'));
    const inputDir = join(root, 'in');
    const themeDir = join(root, 'out', 'demo');
    mkdirSync(inputDir, { recursive: true });
    mkdirSync(themeDir, { recursive: true });
    writeFileSync(join(inputDir, 'preview-top.png'), 'png-bytes');

    const dest = copyThemePreviewTopIfPresent(inputDir, themeDir);
    assert.equal(dest, join(themeDir, 'preview-top.png'));
    assert.equal(existsSync(dest!), true);
    assert.equal(readFileSync(dest!, 'utf8'), 'png-bytes');
  });

  /** preview-top が無ければ null */
  it('copyThemePreviewTopIfPresent returns null when missing', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-preview-top-'));
    const inputDir = join(root, 'in');
    const themeDir = join(root, 'out', 'demo');
    mkdirSync(inputDir, { recursive: true });
    mkdirSync(themeDir, { recursive: true });

    assert.equal(copyThemePreviewTopIfPresent(inputDir, themeDir), null);
  });
});
