/**
 * コンテンツ MCP の書き込み Tool 登録（削除なし）
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod';
import {
  CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION,
  CONTENT_MCP_CREATE_PAGE_DESCRIPTION,
  CONTENT_MCP_GET_ARTICLE_DESCRIPTION,
  CONTENT_MCP_GET_PAGE_DESCRIPTION,
  CONTENT_MCP_LIST_ARTICLES_DESCRIPTION,
  CONTENT_MCP_LIST_PAGES_DESCRIPTION,
  CONTENT_MCP_UPDATE_ARTICLE_DESCRIPTION,
  CONTENT_MCP_UPDATE_PAGE_DESCRIPTION,
} from './contentVocabulary';
import {
  createArticle,
  createPage,
  getArticle,
  getPage,
  listArticles,
  listPages,
  updateArticle,
  updatePage,
} from './handlers';
import { withContentMcpToolRate } from './toolRate';
import {
  articleWriteSchema,
  contentListQuerySchema,
  pageWriteSchema,
} from './wireSchemas';

/** 登録する Tool 名（delete は登録しない） */
export const CONTENT_MCP_TOOL_NAMES = [
  'create_article',
  'create_page',
  'get_article',
  'get_page',
  'update_article',
  'update_page',
  'list_articles',
  'list_pages',
] as const;

/**
 * 記事・固定ページ Tool をサーバーへ登録する
 *
 * @param server MCP サーバー
 */
export function registerContentMcpTools(server: McpServer): void {
  registerArticleTools(server);
  registerPageTools(server);
}

/**
 * 記事 Tool を登録する
 *
 * @param server MCP サーバー
 */
function registerArticleTools(server: McpServer): void {
  server.registerTool(
    'create_article',
    {
      description: CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION,
      inputSchema: articleWriteSchema.shape,
    },
    async (input) =>
      withContentMcpToolRate('create_article', () => createArticle(input)),
  );

  server.registerTool(
    'get_article',
    {
      description: CONTENT_MCP_GET_ARTICLE_DESCRIPTION,
      inputSchema: {
        id: z.number().int().positive().describe('Article post id'),
      },
    },
    async ({ id }) =>
      withContentMcpToolRate('get_article', () => getArticle(id), id),
  );

  server.registerTool(
    'update_article',
    {
      description: CONTENT_MCP_UPDATE_ARTICLE_DESCRIPTION,
      inputSchema: {
        id: z.number().int().positive().describe('Article post id'),
        ...articleWriteSchema.shape,
        updatedAt: z
          .string()
          .min(1)
          .describe('updatedAt from get_article (optimistic lock)'),
      },
    },
    async ({ id, ...input }) =>
      withContentMcpToolRate(
        'update_article',
        () => updateArticle(id, input),
        id,
      ),
  );

  server.registerTool(
    'list_articles',
    {
      description: CONTENT_MCP_LIST_ARTICLES_DESCRIPTION,
      inputSchema: contentListQuerySchema.shape,
    },
    async (input) =>
      withContentMcpToolRate('list_articles', () => listArticles(input)),
  );
}

/**
 * 固定ページ Tool を登録する
 *
 * @param server MCP サーバー
 */
function registerPageTools(server: McpServer): void {
  server.registerTool(
    'create_page',
    {
      description: CONTENT_MCP_CREATE_PAGE_DESCRIPTION,
      inputSchema: pageWriteSchema.shape,
    },
    async (input) =>
      withContentMcpToolRate('create_page', () => createPage(input)),
  );

  server.registerTool(
    'get_page',
    {
      description: CONTENT_MCP_GET_PAGE_DESCRIPTION,
      inputSchema: {
        id: z.number().int().positive().describe('CMS page id'),
      },
    },
    async ({ id }) => withContentMcpToolRate('get_page', () => getPage(id), id),
  );

  server.registerTool(
    'update_page',
    {
      description: CONTENT_MCP_UPDATE_PAGE_DESCRIPTION,
      inputSchema: {
        id: z.number().int().positive().describe('CMS page id'),
        ...pageWriteSchema.shape,
        updatedAt: z
          .string()
          .min(1)
          .describe('updatedAt from get_page (optimistic lock)'),
      },
    },
    async ({ id, ...input }) =>
      withContentMcpToolRate('update_page', () => updatePage(id, input), id),
  );

  server.registerTool(
    'list_pages',
    {
      description: CONTENT_MCP_LIST_PAGES_DESCRIPTION,
      inputSchema: contentListQuerySchema.shape,
    },
    async (input) =>
      withContentMcpToolRate('list_pages', () => listPages(input)),
  );
}
