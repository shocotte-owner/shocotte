/**
 * コンテンツ MCP の静的リソース登録
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  CONTENT_VOCABULARY_GUIDE_URI,
  readContentVocabularyGuideResource,
} from './contentVocabularyGuide';

/**
 * 語彙ガイド等を登録する
 *
 * @param server MCP サーバー
 */
export function registerContentMcpResources(server: McpServer): void {
  server.registerResource(
    'content-vocabulary-guide',
    CONTENT_VOCABULARY_GUIDE_URI,
    {
      title: 'Content vocabulary guide (read first)',
      description:
        'Mandatory vocabulary: article post vs CMS page vs articles hub (pageType articles). Read before create_article or create_page.',
      mimeType: 'text/markdown',
    },
    async () => {
      const content = readContentVocabularyGuideResource();

      return {
        contents: [
          {
            uri: content.uri,
            mimeType: content.mimeType,
            text: content.text,
          },
        ],
      };
    },
  );
}
