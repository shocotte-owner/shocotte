import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';

import { formatEmittedThemePackage } from '../../theme-import/format-emitted-theme-package';

const webRoot = resolve(import.meta.dirname, '../../..');

describe('theme-import/format-emitted-theme-package', () => {
  /** Prettier 設定どおりシングルクォートになることを固定する */
  it('rewrites double-quoted TS to match web Prettier config', () => {
    const themeDir = mkdtempSync(join(tmpdir(), 'shocotte-prettier-theme-'));
    try {
      const filePath = join(themeDir, 'theme.meta.ts');
      writeFileSync(
        filePath,
        'export const Meta = {\n  name: "demo",\n};\n',
        'utf8',
      );

      formatEmittedThemePackage(themeDir, webRoot);

      const formatted = readFileSync(filePath, 'utf8');
      assert.match(formatted, /name: 'demo'/);
      assert.doesNotMatch(formatted, /name: "demo"/);
    } finally {
      rmSync(themeDir, { recursive: true, force: true });
    }
  });

  /** 必須設定が無い場合は未整形のまま成功させない */
  it('rejects when prettier config is missing', () => {
    const themeDir = mkdtempSync(join(tmpdir(), 'shocotte-prettier-skip-'));
    const bareRoot = mkdtempSync(join(tmpdir(), 'shocotte-prettier-root-'));
    try {
      const filePath = join(themeDir, 'theme.meta.ts');
      const original = 'export const Meta = {\n  name: "demo",\n};\n';
      writeFileSync(filePath, original, 'utf8');

      assert.throws(
        () => formatEmittedThemePackage(themeDir, bareRoot),
        /requires the Web Prettier configuration/,
      );
      assert.equal(readFileSync(filePath, 'utf8'), original);
    } finally {
      rmSync(themeDir, { recursive: true, force: true });
      rmSync(bareRoot, { recursive: true, force: true });
    }
  });

  /** 構文エラーを含む生成ソースは整形成功として受け入れない */
  it('rejects a generated source that Prettier cannot parse', () => {
    const themeDir = mkdtempSync(join(tmpdir(), 'shocotte-prettier-invalid-'));
    try {
      const source = 'export const broken = ;';
      const filePath = join(themeDir, 'index.ts');
      writeFileSync(filePath, source, 'utf8');
      assert.throws(() => formatEmittedThemePackage(themeDir, webRoot));
      assert.equal(readFileSync(filePath, 'utf8'), source);
    } finally {
      rmSync(themeDir, { recursive: true, force: true });
    }
  });

  /** 整形依存が未導入でも成功として返さない */
  it('rejects when the formatter dependency is unavailable', () => {
    const isolated = mkdtempSync(
      join(tmpdir(), 'shocotte-prettier-dependency-'),
    );
    try {
      writeFileSync(join(isolated, 'package.json'), '{"type":"module"}');
      copyFileSync(
        join(webRoot, 'scripts/theme-import/format-emitted-theme-package.ts'),
        join(isolated, 'formatter.ts'),
      );
      writeFileSync(
        join(isolated, 'run.ts'),
        "import { formatEmittedThemePackage } from './formatter.ts'; formatEmittedThemePackage(process.argv[2]!, process.argv[3]!);",
      );
      const result = spawnSync(
        process.execPath,
        [
          join(webRoot, 'node_modules/tsx/dist/cli.mjs'),
          join(isolated, 'run.ts'),
          isolated,
          webRoot,
        ],
        { encoding: 'utf8' },
      );
      assert.notEqual(result.status, 0);
      assert.match(
        result.stderr,
        /Cannot find module 'prettier\/bin\/prettier\.cjs'/,
      );
    } finally {
      rmSync(isolated, { recursive: true, force: true });
    }
  });
});
