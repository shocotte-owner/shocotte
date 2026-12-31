import { resolveThemeSlug } from '@/themes/_shared/resolveThemeSlug';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const ENV_KEYS = ['SHOCOTTE_ALLOWED_THEMES'] as const;

/**
 * テスト用に環境変数を退避・復元する
 *
 * @param values 上書きする環境変数
 * @param run 実行するテスト本体
 */
function withEnv(
  values: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>>,
  run: () => void,
): void {
  const saved = Object.fromEntries(
    ENV_KEYS.map((key) => [key, process.env[key]]),
  ) as Record<(typeof ENV_KEYS)[number], string | undefined>;

  for (const key of ENV_KEYS) {
    if (values[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = values[key];
    }
  }

  try {
    run();
  } finally {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = saved[key];
      }
    }
  }
}

describe('resolveThemeSlug', () => {
  /** 登録済み active_theme をそのまま採用する */
  it('uses active_theme from settings when registered', () => {
    withEnv({}, () => {
      assert.equal(resolveThemeSlug({ activeTheme: 'journal' }), 'journal');
    });
  });

  /** 未登録 slug は default にフォールバックする */
  it('falls back to default when active_theme is not registered', () => {
    withEnv({}, () => {
      assert.equal(
        resolveThemeSlug({ activeTheme: 'unknown-theme' }),
        'default',
      );
    });
  });

  /** 空の active_theme は default にフォールバックする */
  it('falls back to default when active_theme is empty', () => {
    withEnv({}, () => {
      assert.equal(resolveThemeSlug({ activeTheme: '' }), 'default');
    });
  });

  /** 旧 studio slug は journal に正規化する */
  it('maps legacy studio slug to journal', () => {
    withEnv({}, () => {
      assert.equal(resolveThemeSlug({ activeTheme: 'studio' }), 'journal');
    });
  });

  /** 許可リスト外の active_theme は拒否して default に落とす */
  it('respects SHOCOTTE_ALLOWED_THEMES for settings', () => {
    withEnv({ SHOCOTTE_ALLOWED_THEMES: 'default' }, () => {
      assert.equal(resolveThemeSlug({ activeTheme: 'journal' }), 'default');
    });
  });
});
