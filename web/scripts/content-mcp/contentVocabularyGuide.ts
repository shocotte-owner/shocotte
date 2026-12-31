/**
 * コンテンツ MCP 事前ガイド（語彙固定。テーマ generation-guide の薄い版）
 */

/** Resource URI */
export const CONTENT_VOCABULARY_GUIDE_URI =
  'shocotte://content/vocabulary-guide';

/**
 * 記事／固定ページ／記事一覧ハブの使い分けガイド（markdown）
 */
export function buildContentVocabularyGuideMarkdown(): string {
  return [
    '# Shocotte content MCP — vocabulary (read first)',
    '',
    '## Do not confuse these',
    '',
    '| Human wording (examples) | Correct tool | Wrong |',
    '| --- | --- | --- |',
    '| article, post, 記事, news item, atelier-style article | `create_article` | `create_page` + `pageType: articles` |',
    '| articles hub, article list page, 記事一覧, index of posts | `create_page` with `pageType: articles` | `create_article` |',
    '| static / about page, 固定ページ | `create_page` with `pageType: normal` | `create_article` |',
    '| contact form page | `create_page` with `pageType: form` | `create_article` |',
    '',
    '## Rules',
    '',
    '1. **Article post** = row in CMS articles. Always `create_article` / `get_article` / `update_article` / `list_articles`.',
    '2. **Page** = CMS page. Always `create_page` / `get_page` / `update_page` / `list_pages`.',
    '3. **`pageType: articles`** = articles **hub** (lists posts). It is still a **page**, not an article post.',
    '4. Ambiguous Japanese 「記事ページ」: prefer clarifying with the human. Default to **`create_article`** when they want a single post-like piece matching a theme article detail — not an articles hub.',
    '5. Matching a theme demo that has both posts and a hub: create the **post** with `create_article` unless they clearly asked for the hub.',
    '6. Do not invent a hub page (`pageType: articles`) to satisfy 「記事」.',
    '',
    '## Publish',
    '',
    'Published status needs OAuth publish scope and site setting allow-publish. Draft create/update still works when publish is denied.',
    '',
  ].join('\n');
}

/**
 * vocabulary guide Resource 本文
 */
export function readContentVocabularyGuideResource(): {
  uri: string;
  mimeType: string;
  text: string;
} {
  return {
    uri: CONTENT_VOCABULARY_GUIDE_URI,
    mimeType: 'text/markdown',
    text: buildContentVocabularyGuideMarkdown(),
  };
}
