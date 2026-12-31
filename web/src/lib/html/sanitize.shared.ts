import type { Config } from 'dompurify';

const ESCAPED_HTML_TAG_PATTERN =
  /&lt;\/?[a-z][a-z0-9:-]*(?:\s[\s\S]*?)?\/?&gt;/i;

/**
 * HTML 欄へソースをビジュアルモードで貼った既存値を表示可能な HTML に戻す
 *
 * HTML タグらしい `&lt;...&gt;` がある場合だけ山括弧を 1 段戻す。
 * 戻した値は必ずこの後 DOMPurify に通す。
 */
export function normalizeEscapedHtmlSource(html: string): string {
  if (!ESCAPED_HTML_TAG_PATTERN.test(html)) {
    return html;
  }

  return html.replaceAll('&lt;', '<').replaceAll('&gt;', '>');
}

/** DOMPurify に渡すサニタイズ設定 */
export const HTML_PURIFY_CONFIG: Config = {
  USE_PROFILES: { html: true, svg: true },
  ADD_TAGS: ['iframe', 'video'],
  ADD_ATTR: [
    'target',
    'rel',
    'allow',
    'allowfullscreen',
    'frameborder',
    'src',
    'title',
    'width',
    'height',
    'data-youtube-video',
    'controls',
    'preload',
    'playsinline',
    'class',
    'viewBox',
    'fill',
    'stroke',
    'stroke-width',
    'stroke-linecap',
    'stroke-linejoin',
    'd',
    'xmlns',
  ],
  FORBID_TAGS: ['script', 'foreignObject'],
};

const YOUTUBE_IFRAME_SRC =
  /^https:\/\/(?:www\.)?(?:youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/)/;

const STORAGE_MEDIA_SRC = /^\/storage\/media\//;

/** iframe src が YouTube embed か */
function isAllowedYoutubeIframeSrc(src: string | null | undefined): boolean {
  if (!src) {
    return false;
  }

  return YOUTUBE_IFRAME_SRC.test(src);
}

/** 自サイト media 以外の video を除去する */
function stripUnsafeVideos(html: string): string {
  return html.replace(/<video\b[\s\S]*?<\/video>/gi, (match) => {
    const srcMatch = match.match(/\bsrc=(['"])(.*?)\1/i);
    if (srcMatch && STORAGE_MEDIA_SRC.test(srcMatch[2])) {
      return match;
    }

    return '';
  });
}

/** YouTube 以外の iframe を除去する（子ノードの有無は問わない） */
function stripUnsafeIframes(html: string): string {
  return html.replace(/<iframe\b[\s\S]*?<\/iframe>/gi, (match) => {
    const srcMatch = match.match(/\bsrc=(['"])(.*?)\1/i);
    if (srcMatch && isAllowedYoutubeIframeSrc(srcMatch[2])) {
      return match;
    }

    return '';
  });
}

/** DOMPurify 通過後の追加フィルタ */
export function postProcessSanitizedHtml(html: string): string {
  return stripUnsafeVideos(stripUnsafeIframes(html));
}
