/**
 * 公開パンくず用に middleware が request へ載せるヘッダ名
 */

/** 公開の無印 pathname（locale プレフィックス除去後） */
export const SHOCOTTE_PATHNAME_HEADER = 'x-shocotte-pathname';

/** ブラウザ search（? 付き可） */
export const SHOCOTTE_SEARCH_HEADER = 'x-shocotte-search';
