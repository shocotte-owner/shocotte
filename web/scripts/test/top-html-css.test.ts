import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  validateTopHtmlCss,
  validateTopHtmlCssFragments,
} from '../top-html-css';

const WEB_ROOT = resolve(import.meta.dirname, '../..');

describe('TOP HTML CSS validation', () => {
  /** バリアント・任意値・テーマ定義の class と本文の特殊文字を受理する */
  it('accepts generated utilities and theme selectors without evaluating HTML', async () => {
    assert.deepEqual(
      await validateTopHtmlCss(WEB_ROOT, 'default', [
        '<section class="theme-default md:flex -mt-8 bg-accent tracking-[0.12em]">`code` ${name} \\ text</section>',
        '<div class="hover:underline w-[17px]">English</div>',
      ]),
      [],
    );
  });

  /** group / peer マーカー単体は使えない class として拒否しない */
  it('accepts bare group and peer marker classes', async () => {
    assert.deepEqual(
      await validateTopHtmlCss(WEB_ROOT, 'default', [
        '<div class="group">ja</div>',
        '<div class="peer group/card">en</div>',
      ]),
      [],
    );
  });

  /** 未生成 class を後の本番ビルドまで受け入れない */
  it('rejects undefined and misspelled classes in every language', async () => {
    assert.deepEqual(
      await validateTopHtmlCss(WEB_ROOT, 'default', [
        '<section class="flex">日本語</section>',
        '<section class="only-live-top md:flxe">English</section>',
      ]),
      ['md:flxe', 'only-live-top'],
    );
  });

  /** 不足 class をセクションと locale に紐付ける */
  it('reports missing classes per section and locale', async () => {
    assert.deepEqual(
      await validateTopHtmlCssFragments(WEB_ROOT, 'default', [
        {
          sectionId: 'hero',
          locale: 'ja',
          html: '<section class="group only-live-top">日本語</section>',
        },
        {
          sectionId: 'hero',
          locale: 'en',
          html: '<section class="md:flxe">English</section>',
        },
      ]),
      [
        {
          sectionId: 'hero',
          locale: 'ja',
          classes: ['only-live-top'],
        },
        {
          sectionId: 'hero',
          locale: 'en',
          classes: ['md:flxe'],
        },
      ],
    );
  });

  /** テーマ境界を越えたファイルを検証対象にできない */
  it('rejects traversal in a theme slug', async () => {
    await assert.rejects(
      validateTopHtmlCss(WEB_ROOT, '../default', ['<p class="flex">x</p>']),
      /invalid/,
    );
  });

  /** CLI の標準入力と結果は JSON で受け渡す */
  it('validates through the CLI using stdin', () => {
    const result = spawnSync(
      process.execPath,
      ['node_modules/tsx/dist/cli.mjs', 'scripts/validate-top-html-css.ts'],
      {
        cwd: WEB_ROOT,
        input: JSON.stringify({
          slug: 'default',
          fragments: [
            {
              sectionId: 'a',
              locale: 'ja',
              html: '<p class="only-live-top">${process.exit(1)}</p>',
            },
          ],
        }),
        encoding: 'utf8',
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
      violations: [
        {
          sectionId: 'a',
          locale: 'ja',
          classes: ['only-live-top'],
        },
      ],
    });
  });
});
