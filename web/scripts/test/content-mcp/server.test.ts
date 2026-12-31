import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION,
  CONTENT_MCP_CREATE_PAGE_DESCRIPTION,
  CONTENT_MCP_PAGE_TYPE_DESCRIBE,
} from '../../content-mcp/contentVocabulary';
import {
  buildContentVocabularyGuideMarkdown,
  CONTENT_VOCABULARY_GUIDE_URI,
  readContentVocabularyGuideResource,
} from '../../content-mcp/contentVocabularyGuide';
import {
  CONTENT_MCP_SERVER_NAME,
  createShocotteContentMcpServer,
} from '../../content-mcp/createShocotteContentMcpServer';
import { CONTENT_MCP_TOOL_NAMES } from '../../content-mcp/registerContentMcpTools';
import { pageWriteSchema } from '../../content-mcp/wireSchemas';

describe('content-mcp/server', () => {
  /** テーマ口と server name が異なる */
  it('uses shocotte-content distinct from theme server name', () => {
    assert.equal(CONTENT_MCP_SERVER_NAME, 'shocotte-content');
    assert.notEqual(CONTENT_MCP_SERVER_NAME, 'shocotte-theme');
  });

  /** 記事・固定ページの 8 Tool を登録する（delete は含まない） */
  it('registers write tools without delete', () => {
    const server = createShocotteContentMcpServer();
    const registered = (
      server as unknown as { _registeredTools: Record<string, unknown> }
    )._registeredTools;
    const names = Object.keys(registered).sort();

    assert.deepEqual(names, [...CONTENT_MCP_TOOL_NAMES].sort());
    assert.ok(!('delete_article' in registered));
    assert.ok(!('delete_page' in registered));
  });
});

describe('content-mcp/vocabulary', () => {
  /** create_article は記事投稿向けで pageType articles を否定する */
  it('create_article description forbids pageType articles for posts', () => {
    assert.match(CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION, /create_article/);
    assert.match(
      CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION,
      /Do NOT use create_page/,
    );
    assert.match(CONTENT_MCP_CREATE_ARTICLE_DESCRIPTION, /pageType articles/);
  });

  /** create_page は articles がハブであり記事投稿ではないと述べる */
  it('create_page description marks articles as hub not post', () => {
    assert.match(CONTENT_MCP_CREATE_PAGE_DESCRIPTION, /articles hub/i);
    assert.match(CONTENT_MCP_CREATE_PAGE_DESCRIPTION, /NOT an article post/);
    assert.match(CONTENT_MCP_CREATE_PAGE_DESCRIPTION, /create_article instead/);
  });

  /** pageType スキーマ説明がハブと投稿を分ける */
  it('pageType zod describe rejects hub-as-post confusion', () => {
    const shape = pageWriteSchema.shape.pageType;
    const description = shape.description ?? '';

    assert.equal(description, CONTENT_MCP_PAGE_TYPE_DESCRIBE);
    assert.match(description, /articles hub/i);
    assert.match(description, /Never use create_page with pageType articles/);
    assert.match(description, /create_article/);
  });

  /** ガイドが曖昧な「記事ページ」の既定を create_article に置く */
  it('vocabulary guide defaults ambiguous article page to create_article', () => {
    const md = buildContentVocabularyGuideMarkdown();

    assert.match(md, /create_article/);
    assert.match(md, /pageType: articles/);
    assert.match(md, /記事ページ/);
    assert.match(md, /Default to \*\*`create_article`\*\*/);
    assert.match(md, /Do not invent a hub page/);
  });

  /** Resource 読取の URI と本文が一致する */
  it('vocabulary guide resource uses fixed uri and markdown body', () => {
    const resource = readContentVocabularyGuideResource();

    assert.equal(resource.uri, CONTENT_VOCABULARY_GUIDE_URI);
    assert.equal(resource.mimeType, 'text/markdown');
    assert.equal(resource.text, buildContentVocabularyGuideMarkdown());
  });
});
