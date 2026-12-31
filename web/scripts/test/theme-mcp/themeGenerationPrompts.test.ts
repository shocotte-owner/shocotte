import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildThemeIdentifierQuestionForHuman,
  formatRegisteredThemesForHuman,
} from '../../theme-mcp/themeGenerationPrompts';

describe('theme-mcp/themeGenerationPrompts', () => {
  /** 人間向け文面は登録済み一覧と上記以外を示す */
  it('asks for a slug outside the registered list', () => {
    const themes = [
      {
        slug: 'default',
        name: 'Default',
        description: '',
        coversMember: false,
        coversEc: false,
        version: '1.0.0',
        origin: 'builtin' as const,
      },
    ];

    const question = buildThemeIdentifierQuestionForHuman(themes);
    assert.match(question, /既に登録されている識別子: default（Default）/);
    assert.match(question, /上記以外/);
    assert.doesNotMatch(question, /選ぶ/);
  });

  /** 登録済みが無いときの列挙 */
  it('formats empty registered list for humans', () => {
    assert.equal(
      formatRegisteredThemesForHuman([]),
      '（登録済みテーマはありません）',
    );
  });
});
