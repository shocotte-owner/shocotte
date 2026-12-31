import {
  normalizeTopArticlesLimit,
  TOP_ARTICLES_LIMIT_DEFAULT,
} from '@/lib/topArticlesLimit';
import { match } from 'ts-pattern';

/** TOP セクション種別 */
export type TopSectionType = 'html' | 'articles';

/** 管理・保存用 HTML セクション */
export type TopHtmlSectionDraft = {
  id: string;
  type: 'html';
  bodyHtml: string;
};

/** 管理・保存用 記事一覧セクション */
export type TopArticlesSectionDraft = {
  id: string;
  type: 'articles';
  limit: number;
};

/** 管理画面のセクション下書き */
export type TopSectionDraft = TopHtmlSectionDraft | TopArticlesSectionDraft;

/** 空の HTML セクションを作る */
export function createHtmlSectionDraft(): TopHtmlSectionDraft {
  return {
    id: crypto.randomUUID(),
    type: 'html',
    bodyHtml: '',
  };
}

/** 空の記事一覧セクションを作る */
export function createArticlesSectionDraft(): TopArticlesSectionDraft {
  return {
    id: crypto.randomUUID(),
    type: 'articles',
    limit: TOP_ARTICLES_LIMIT_DEFAULT,
  };
}

/** 種別の空セクションを作る（並べ替え時は id を引き継ぐ） */
export function createSectionDraft(
  type: TopSectionType,
  id = crypto.randomUUID(),
): TopSectionDraft {
  return match(type)
    .with('html', () => ({ ...createHtmlSectionDraft(), id }))
    .with('articles', () => ({ ...createArticlesSectionDraft(), id }))
    .exhaustive();
}

/** 文字列フィールドを読む */
function readString(entry: object, key: string): string {
  if (!(key in entry)) {
    return '';
  }

  const value = (entry as Record<string, unknown>)[key];

  return typeof value === 'string' ? value : String(value ?? '');
}

/** JSON 1 件を下書きへ */
function parseDraftEntry(entry: unknown): TopSectionDraft | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const id = readString(entry, 'id').trim();
  const type = readString(entry, 'type');
  if (id === '') {
    return null;
  }

  return match(type)
    .with('html', () => ({
      id,
      type: 'html' as const,
      bodyHtml: readString(entry, 'bodyHtml'),
    }))
    .with('articles', () => ({
      id,
      type: 'articles' as const,
      limit: normalizeTopArticlesLimit(
        'limit' in entry ? (entry as { limit: unknown }).limit : undefined,
      ),
    }))
    .otherwise(() => null);
}

/** 設定 JSON を配列へ */
function coerceTopSectionsJson(json: string): unknown {
  if (Array.isArray(json)) {
    return json;
  }

  if (typeof json !== 'string' || json.trim() === '') {
    return [];
  }

  return JSON.parse(json);
}

/** 設定 JSON を編集用セクション列にする */
export function parseTopSectionsForEdit(json: string): TopSectionDraft[] {
  try {
    const parsed = coerceTopSectionsJson(json);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry) => parseDraftEntry(entry))
      .filter((entry): entry is TopSectionDraft => entry !== null);
  } catch {
    return [];
  }
}

/** セクション列を設定 JSON にする（Core の必須キーを揃える） */
export function serializeTopSections(sections: TopSectionDraft[]): string {
  return JSON.stringify(
    sections.map((section) =>
      match(section)
        .with({ type: 'html' }, (html) => ({
          id: html.id,
          type: 'html',
          bodyHtml: html.bodyHtml,
        }))
        .with({ type: 'articles' }, (articles) => ({
          id: articles.id,
          type: 'articles',
          limit: normalizeTopArticlesLimit(articles.limit),
        }))
        .exhaustive(),
    ),
  );
}
