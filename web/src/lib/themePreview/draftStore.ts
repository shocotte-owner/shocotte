import type { ArticleFormValues } from '@/components/admin/article-form/articleFormTypes';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { isPreviewDraftId } from '@/lib/themePreview/draftId';
import type { TopPreviewFormValues } from '@/lib/themePreview/mapTopDraftToPreview';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** 下書きの有効期限（ミリ秒） */
const PREVIEW_DRAFT_TTL_MS = 10 * 60 * 1000;

/** 記事プレビュー下書き */
export type ArticlePreviewDraft = {
  kind: 'article';
  values: ArticleFormValues;
  categoryLabel: string;
  tagLabel: string;
};

/** 固定ページプレビュー下書き */
export type PagePreviewDraft = {
  kind: 'page';
  values: PageFormValues;
};

/** TOP プレビュー下書き */
export type TopPreviewDraft = {
  kind: 'top';
  values: TopPreviewFormValues;
};

/** テーマプレビュー下書き */
export type ThemePreviewDraft =
  ArticlePreviewDraft | PagePreviewDraft | TopPreviewDraft;

/** ディスク上のレコード */
type StoredPreviewDraft = ThemePreviewDraft & { expiresAt: number };

/**
 * 下書きファイルを置くディレクトリ
 */
function previewDraftDir(): string {
  return join(tmpdir(), 'shocotte-theme-preview');
}

/**
 * 下書きファイルパス。不正 ID は null
 *
 * @param draftId 下書き ID
 */
function previewDraftPath(draftId: string): string | null {
  if (!isPreviewDraftId(draftId)) {
    return null;
  }

  return join(previewDraftDir(), `${draftId}.json`);
}

/**
 * オブジェクトレコードか
 *
 * @param value 未知の値
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

/**
 * values フィールドがあるか
 *
 * @param value レコード
 */
function hasDraftValues(value: Record<string, unknown>): boolean {
  return typeof value.values === 'object' && value.values !== null;
}

/**
 * 記事下書きか
 *
 * @param value レコード
 */
function isArticlePreviewDraft(
  value: Record<string, unknown>,
): value is ArticlePreviewDraft & Record<string, unknown> {
  return (
    value.kind === 'article' &&
    typeof value.categoryLabel === 'string' &&
    typeof value.tagLabel === 'string' &&
    hasDraftValues(value)
  );
}

/**
 * 固定ページ下書きか
 *
 * @param value レコード
 */
function isPagePreviewDraft(
  value: Record<string, unknown>,
): value is PagePreviewDraft & Record<string, unknown> {
  return value.kind === 'page' && hasDraftValues(value);
}

/**
 * TOP 下書きの values 形か
 *
 * @param values values オブジェクト
 */
function isTopPreviewFormValues(
  values: object,
): values is TopPreviewFormValues {
  if (!isRecord(values)) {
    return false;
  }

  const display = values.display;
  if (display !== 'sections' && display !== 'page') {
    return false;
  }

  return (
    typeof values.pageSlug === 'string' &&
    Array.isArray(values.sections) &&
    typeof values.metaTitle === 'string' &&
    typeof values.metaDescription === 'string'
  );
}

/**
 * TOP 下書きか
 *
 * @param value レコード
 */
function isTopPreviewDraft(
  value: Record<string, unknown>,
): value is TopPreviewDraft & Record<string, unknown> {
  if (value.kind !== 'top' || !hasDraftValues(value)) {
    return false;
  }

  return isTopPreviewFormValues(value.values as object);
}

/**
 * 値がプレビュー下書きか
 *
 * @param value JSON
 */
function isThemePreviewDraft(value: unknown): value is ThemePreviewDraft {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isArticlePreviewDraft(value) ||
    isPagePreviewDraft(value) ||
    isTopPreviewDraft(value)
  );
}

/**
 * 期限付きレコードとして読めるか
 *
 * @param value JSON オブジェクト
 */
function isStoredPreviewDraft(value: unknown): value is StoredPreviewDraft {
  if (!isRecord(value) || typeof value.expiresAt !== 'number') {
    return false;
  }

  return isThemePreviewDraft(value);
}

/**
 * 期限切れまたは壊れた下書きファイルを捨てる
 *
 * @param filePath ファイルパス
 */
async function discardPreviewDraftFile(filePath: string): Promise<null> {
  await unlink(filePath).catch(() => undefined);

  return null;
}

/**
 * JSON 文字列を読む。壊れていれば null
 *
 * @param raw ファイル本文
 */
function parseJsonValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * ディスクから期限付き下書きを読む
 *
 * @param draftId 下書き ID
 */
async function readStoredPreviewFile(
  draftId: string,
): Promise<StoredPreviewDraft | null> {
  const filePath = previewDraftPath(draftId);
  if (filePath === null) {
    return null;
  }

  const raw = await readFile(filePath, 'utf8').catch(() => null);
  if (raw === null) {
    return null;
  }

  const parsed = parseJsonValue(raw);
  if (!isStoredPreviewDraft(parsed) || parsed.expiresAt < Date.now()) {
    return discardPreviewDraftFile(filePath);
  }

  return parsed;
}

/**
 * プレビュー下書きを保存し ID を返す
 *
 * @param draft 下書き
 */
export async function putPreviewDraft(
  draft: ThemePreviewDraft,
): Promise<string> {
  const draftId = randomUUID();
  const filePath = join(previewDraftDir(), `${draftId}.json`);
  const record: StoredPreviewDraft = {
    ...draft,
    expiresAt: Date.now() + PREVIEW_DRAFT_TTL_MS,
  };
  await mkdir(previewDraftDir(), { recursive: true });
  await writeFile(filePath, JSON.stringify(record), 'utf8');

  return draftId;
}

/**
 * プレビュー下書きを読む。期限切れ・不正は null
 *
 * @param draftId 下書き ID
 * @param kind 期待する kind
 */
export async function readPreviewDraft(
  draftId: string,
  kind: 'article',
): Promise<ArticlePreviewDraft | null>;
/**
 * プレビュー下書きを読む。期限切れ・不正は null
 *
 * @param draftId 下書き ID
 * @param kind 期待する kind
 */
export async function readPreviewDraft(
  draftId: string,
  kind: 'page',
): Promise<PagePreviewDraft | null>;
/**
 * プレビュー下書きを読む。期限切れ・不正は null
 *
 * @param draftId 下書き ID
 * @param kind 期待する kind
 */
export async function readPreviewDraft(
  draftId: string,
  kind: 'top',
): Promise<TopPreviewDraft | null>;
/**
 * プレビュー下書きを読む。期限切れ・不正は null
 *
 * @param draftId 下書き ID
 * @param kind 期待する kind
 */
export async function readPreviewDraft(
  draftId: string,
  kind: ThemePreviewDraft['kind'],
): Promise<ThemePreviewDraft | null> {
  const stored = await readStoredPreviewFile(draftId);
  if (stored === null || stored.kind !== kind) {
    return null;
  }

  return stored;
}
