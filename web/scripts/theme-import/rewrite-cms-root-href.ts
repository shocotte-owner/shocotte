/**
 * TOP html 本文の相対 href を CMS ルートパスへ直す
 */
import { match } from 'ts-pattern';
import {
  type LintHtmlElement,
  type LintHtmlNode,
  visitLintHtmlElements,
} from './lint-part-html-tree';

/** 書き換え結果（leave は元文字列を返す） */
type CmsRootHrefRewrite =
  | { action: 'leave' }
  | { action: 'toRoot'; suffix: string }
  | { action: 'toSegment'; stem: string; suffix: string };

/**
 * スキーム付き URI か
 *
 * @param href trim 済み href
 */
function hasUriScheme(href: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(href);
}

/**
 * パスとクエリ／フラグメントを分ける
 *
 * @param href trim 済み href
 */
function splitHrefPathAndSuffix(href: string): {
  path: string;
  suffix: string;
} {
  const index = href.search(/[?#]/);
  if (index === -1) {
    return { path: href, suffix: '' };
  }

  return { path: href.slice(0, index), suffix: href.slice(index) };
}

/**
 * 触ってはいけない href か
 *
 * @param href trim 済み href
 */
function shouldLeaveCmsRootHref(href: string): boolean {
  if (href === '') {
    return true;
  }
  if (hasUriScheme(href)) {
    return true;
  }
  return href.startsWith('#') || href.startsWith('/');
}

/**
 * 相対パスの最後のファイル名
 *
 * @param path クエリ無しの相対パス
 */
function lastPathSegment(path: string): string {
  const parts = path.replaceAll('\\', '/').split('/');
  const meaningful = parts.filter(
    (part) => part !== '' && part !== '.' && part !== '..',
  );

  return meaningful[meaningful.length - 1] ?? '';
}

/**
 * 相対パスを CMS ルートへ分類する
 *
 * @param path クエリ無しの相対パス
 * @param suffix クエリまたはフラグメント
 */
function classifyRelativePath(
  path: string,
  suffix: string,
): CmsRootHrefRewrite {
  const last = lastPathSegment(path);
  const stem = last.replace(/\.html$/i, '');

  return match(stem.toLowerCase())
    .with('', 'index', () => ({ action: 'toRoot' as const, suffix }))
    .otherwise(() => ({ action: 'toSegment' as const, stem, suffix }));
}

/**
 * href の書き換え方針を決める
 *
 * @param href 属性値
 */
function classifyCmsRootHref(href: string): CmsRootHrefRewrite {
  const trimmed = href.trim();
  if (shouldLeaveCmsRootHref(trimmed)) {
    return { action: 'leave' };
  }

  const { path, suffix } = splitHrefPathAndSuffix(trimmed);

  return match(path)
    .with('.', './', () => ({ action: 'toRoot' as const, suffix }))
    .otherwise(() => classifyRelativePath(path, suffix));
}

/**
 * 相対ページ href を CMS のルート相対へ直す
 *
 * スキーム・`#`・`/` 始まりは触らない
 *
 * @param href 元の href
 */
export function rewriteCmsRootHref(href: string): string {
  return match(classifyCmsRootHref(href))
    .with({ action: 'leave' }, () => href)
    .with({ action: 'toRoot' }, ({ suffix }) => `/${suffix}`)
    .with({ action: 'toSegment' }, ({ stem, suffix }) => `/${stem}${suffix}`)
    .exhaustive();
}

/**
 * ツリー内の a / area の href だけ書き換える。テーマメディアの src は theme-import-media 側
 *
 * @param root 走査ルート
 */
export function rewriteCmsRootHrefsInTree(root: LintHtmlNode): void {
  visitLintHtmlElements(root, (element: LintHtmlElement) => {
    match(element.tagName)
      .with('a', 'area', () => {
        const href = element.attrs.find((attr) => attr.name === 'href');
        if (href === undefined) {
          return;
        }
        href.value = rewriteCmsRootHref(href.value);
      })
      .otherwise(() => undefined);
  });
}
