/**
 * page.home の top-html-body 内側を CMS TOP セクション列へ読む
 */
import { THEME_IMPORT_FALLBACK_LOCALE } from '@/lib/themeImportLocales';
import { TOP_ARTICLES_LIMIT_DEFAULT } from '@/lib/topArticlesLimit';
import { type DefaultTreeAdapterTypes, parse, serializeOuter } from 'parse5';
import { match } from 'ts-pattern';
import {
  type LintHtmlElement,
  type LintHtmlNode,
  visitLintHtmlElements,
} from './lint-part-html-tree';
import { rewriteCmsRootHrefsInTree } from './rewrite-cms-root-href';

/** CMS 保存用 bodyHtml（locale マップ。抽出時は主言語のみ） */
export type ExtractedThemeHtmlBody = Record<string, string>;

/** CMS 保存用 HTML セクション（管理下書きと同形） */
export type ExtractedThemeHtmlSection = {
  id: string;
  type: 'html';
  bodyHtml: ExtractedThemeHtmlBody;
};

/** CMS 保存用 記事一覧セクション（管理下書きと同形） */
export type ExtractedThemeArticlesSection = {
  id: string;
  type: 'articles';
  limit: number;
};

/** 取込が書く TOP セクション 1 件 */
export type ExtractedThemeTopSection =
  ExtractedThemeHtmlSection | ExtractedThemeArticlesSection;

/** 枠の種別（未知値は読まない） */
type TopSectionFrameType = 'html' | 'articles';

/** parse5 子ノード */
type HtmlChildNode = DefaultTreeAdapterTypes.ChildNode;

/**
 * 要素ノードか
 *
 * @param node parse5 ノード
 */
function isHtmlElement(
  node: HtmlChildNode | LintHtmlNode,
): node is LintHtmlElement {
  return node.nodeName !== '#text' && node.nodeName !== '#comment';
}

/**
 * 直下の `<section>` か
 *
 * @param node parse5 子ノード
 */
function isDirectSectionElement(node: HtmlChildNode): node is LintHtmlElement {
  return isHtmlElement(node) && node.tagName === 'section';
}

/**
 * 空白テキストまたはコメントか
 *
 * @param node parse5 子ノード
 */
function isIgnorableHtmlNode(node: HtmlChildNode): boolean {
  if (node.nodeName === '#comment') {
    return true;
  }
  if (node.nodeName !== '#text' || !('value' in node)) {
    return false;
  }

  return node.value.trim() === '';
}

/**
 * 親要素（文書ノードは null）
 *
 * @param element 現在要素
 */
function parentElement(element: LintHtmlElement): LintHtmlElement | null {
  const parent = element.parentNode;
  if (parent === null || !('tagName' in parent)) {
    return null;
  }

  return parent;
}

/**
 * 属性値を読む
 *
 * @param element 要素
 * @param name 属性名
 */
function readAttr(element: LintHtmlElement, name: string): string | undefined {
  return element.attrs.find((attr) => attr.name === name)?.value;
}

/**
 * 枠種別。未知値は undefined
 *
 * @param element 要素
 */
function readTopSectionFrameType(
  element: LintHtmlElement,
): TopSectionFrameType | undefined {
  const value = readAttr(element, 'data-shocotte-top-section');
  if (value === undefined) {
    return undefined;
  }

  return match(value)
    .with('html', () => 'html' as const)
    .with('articles', () => 'articles' as const)
    .otherwise(() => undefined);
}

/**
 * 別の TOP 枠の内側か
 *
 * @param element 現在要素
 */
function isInsideTopSectionFrame(element: LintHtmlElement): boolean {
  let current = parentElement(element);
  while (current !== null) {
    if (readTopSectionFrameType(current) !== undefined) {
      return true;
    }
    current = parentElement(current);
  }

  return false;
}

/**
 * page.home の html / articles 枠を文書順で列挙する
 *
 * @param document 解析済み HTML
 */
function collectTopSectionFrames(
  document: DefaultTreeAdapterTypes.Document,
): LintHtmlElement[] {
  const frames: LintHtmlElement[] = [];

  visitLintHtmlElements(document, (element) => {
    if (readTopSectionFrameType(element) === undefined) {
      return;
    }
    if (isInsideTopSectionFrame(element)) {
      return;
    }
    frames.push(element);
  });

  return frames;
}

/**
 * 枠内のスロット要素
 *
 * @param frame 枠
 * @param slotId data-shocotte-slot 値
 */
function findSlotInFrame(
  frame: LintHtmlElement,
  slotId: string,
): LintHtmlElement | undefined {
  let found: LintHtmlElement | undefined;
  visitLintHtmlElements(frame, (element) => {
    if (found !== undefined) {
      return;
    }
    if (readAttr(element, 'data-shocotte-slot') === slotId) {
      found = element;
    }
  });

  return found;
}

/**
 * 連続する非 `<section>` を 1 つの HTML にまとめる
 *
 * @param pending 直下ノード
 */
function serializePendingHtmlChunk(pending: HtmlChildNode[]): string | null {
  if (!pending.some((node) => !isIgnorableHtmlNode(node))) {
    return null;
  }

  return pending.map((node) => serializeOuter(node)).join('');
}

/**
 * top-html-body 直下を html 本文列にする
 *
 * @param slot top-html-body 要素
 */
function splitHtmlSlotBodies(slot: LintHtmlElement): string[] {
  const chunks: string[] = [];
  let pending: HtmlChildNode[] = [];

  for (const child of slot.childNodes) {
    if (!isDirectSectionElement(child)) {
      pending.push(child);
      continue;
    }
    const flushed = serializePendingHtmlChunk(pending);
    pending = [];
    if (flushed !== null) {
      chunks.push(flushed);
    }
    chunks.push(serializeOuter(child));
  }

  const trailing = serializePendingHtmlChunk(pending);
  if (trailing !== null) {
    chunks.push(trailing);
  }

  return chunks.filter((html) => html.trim() !== '');
}

/**
 * 抽出 HTML を CMS 保存用 locale マップに包む
 *
 * @param html 部品 HTML から読んだ本文
 */
function wrapExtractedBodyHtml(html: string): ExtractedThemeHtmlBody {
  return { [THEME_IMPORT_FALLBACK_LOCALE]: html };
}

/**
 * html 枠から CMS html 行を作る
 *
 * @param frame html 枠
 * @param nextHtmlId 次の imported-html-N
 */
function extractHtmlRowsFromFrame(
  frame: LintHtmlElement,
  nextHtmlId: number,
): { rows: ExtractedThemeHtmlSection[]; nextHtmlId: number } {
  const slot = findSlotInFrame(frame, 'top-html-body');
  if (slot === undefined) {
    return { rows: [], nextHtmlId };
  }

  rewriteCmsRootHrefsInTree(slot);
  const bodies = splitHtmlSlotBodies(slot);
  let htmlId = nextHtmlId;
  const rows = bodies.map((bodyHtml) => {
    htmlId += 1;

    return {
      id: `imported-html-${htmlId}`,
      type: 'html' as const,
      bodyHtml: wrapExtractedBodyHtml(bodyHtml),
    };
  });

  return { rows, nextHtmlId: htmlId };
}

/**
 * page.home HTML から CMS TOP セクション列を読む
 *
 * 枠が無ければ空配列。未知枠種別は出さない。CLI 未接続
 *
 * @param html page.home 部品 HTML
 */
export function extractThemeTopSections(
  html: string,
): ExtractedThemeTopSection[] {
  const frames = collectTopSectionFrames(parse(html));
  const sections: ExtractedThemeTopSection[] = [];
  let htmlId = 0;
  let articlesId = 0;

  for (const frame of frames) {
    const type = readTopSectionFrameType(frame);
    if (type === undefined) {
      continue;
    }

    match(type)
      .with('html', () => {
        const extracted = extractHtmlRowsFromFrame(frame, htmlId);
        htmlId = extracted.nextHtmlId;
        sections.push(...extracted.rows);
      })
      .with('articles', () => {
        articlesId += 1;
        sections.push({
          id: `imported-articles-${articlesId}`,
          type: 'articles',
          limit: TOP_ARTICLES_LIMIT_DEFAULT,
        });
      })
      .exhaustive();
  }

  return sections;
}
