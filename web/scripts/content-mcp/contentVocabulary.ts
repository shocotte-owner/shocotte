/**
 * コンテンツ MCP の語彙・Tool 説明（記事と固定ページ／記事一覧ハブの取り違え防止）
 */

/** pageType のスキーマ説明（articles ≠ 記事投稿） */
export const CONTENT_MCP_PAGE_TYPE_DESCRIBE =
  'Page kind on a CMS page (fixed page), not an article post. ' +
  'normal = static page body. ' +
  'articles = articles hub (lists article posts; still a page, use create_page). ' +
  'form = form page. ' +
  'Never use create_page with pageType articles when the human asked for an article post — use create_article.';

/** create_article */
export const CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION =
  'create_article: Create one article post (CMS articles). ' +
  'Use this when the human asks for an article / 記事 / post / news item. ' +
  'Do NOT use create_page or pageType articles for that. ' +
  'Articles hub listing pages are create_page with pageType articles. ' +
  'Same fields as the admin article form. Published status requires mcp:content:publish and site allow-publish.';

/** create_page */
export const CONTENT_MCP_CREATE_PAGE_DESCRIPTION =
  'create_page: Create one CMS page (fixed page): pageType normal | articles | form. ' +
  'pageType articles is an articles hub (index of article posts), NOT an article post. ' +
  'If the human asks for an article / 記事 / post, use create_article instead. ' +
  'Same fields as the admin page form. Published requires mcp:content:publish and site allow-publish.';

/** update_article */
export const CONTENT_MCP_UPDATE_ARTICLE_DESCRIPTION =
  'Update one article post by id. Requires updatedAt from get_article. ' +
  'Not for pages or articles hubs. Published status requires mcp:content:publish and site allow-publish.';

/** update_page */
export const CONTENT_MCP_UPDATE_PAGE_DESCRIPTION =
  'Update one CMS page by id (including pageType articles hubs). Requires updatedAt from get_page. ' +
  'Not for article posts — those use update_article. Published requires mcp:content:publish and site allow-publish.';

/** get_article */
export const CONTENT_MCP_GET_ARTICLE_DESCRIPTION =
  'Fetch one article post by id. Not a page or articles hub.';

/** get_page */
export const CONTENT_MCP_GET_PAGE_DESCRIPTION =
  'Fetch one CMS page by id (normal / articles hub / form). Not an article post.';

/** list_articles */
export const CONTENT_MCP_LIST_ARTICLES_DESCRIPTION =
  'List or search article posts. Query params match Admin index (q, status, sort, dir, page, perPage).';

/** list_pages */
export const CONTENT_MCP_LIST_PAGES_DESCRIPTION =
  'List or search CMS pages (including articles hubs). Query params match Admin index (q, status, sort, dir, page, perPage).';
