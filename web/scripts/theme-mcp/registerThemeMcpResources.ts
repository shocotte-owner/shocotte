/**
 * テーマ契約 MCP の静的リソース登録
 */
import {
  McpServer,
  ResourceTemplate,
} from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  parseBriefSlugFromUri,
  readRegisteredThemesResource,
  readThemeBriefResource,
  readThemeCatalogResource,
  readThemeGenerationGuideResource,
  readThemeImportedNavShellCssResource,
  THEME_BRIEF_URI_PREFIX,
  THEME_CATALOG_URI,
  THEME_GENERATION_GUIDE_URI,
  THEME_IMPORTED_NAV_SHELL_CSS_URI,
  THEME_REGISTERED_URI,
  type ThemeMcpResourceContent,
} from './handlers';

/** 固定 URI のリソース定義 */
type StaticThemeMcpResource = {
  name: string;
  uri: string;
  title: string;
  description: string;
  mimeType: string;
  read: () => ThemeMcpResourceContent;
};

const STATIC_THEME_MCP_RESOURCES: StaticThemeMcpResource[] = [
  {
    name: 'theme-generation-guide',
    uri: THEME_GENERATION_GUIDE_URI,
    title: 'Theme generation guide (read first)',
    description:
      'Mandatory workflow before generating theme HTML: ask the human for theme identifier, required manifest file, tool order. Also: keep Tailwind visual classes, tokens, user-menu inner chrome, and inline SVG in the home html section.',
    mimeType: 'text/markdown',
    read: readThemeGenerationGuideResource,
  },
  {
    name: 'theme-registered',
    uri: THEME_REGISTERED_URI,
    title: 'Registered themes',
    description:
      'Theme identifiers and display names currently registered under web/src/themes.',
    mimeType: 'application/json',
    read: readRegisteredThemesResource,
  },
  {
    name: 'theme-catalog',
    uri: THEME_CATALOG_URI,
    title: 'Theme part catalog',
    description:
      'Shocotte theme import catalog JSON: parts, slots, tokens, and catalog.binds (complete CMS bind vocabulary). Read theme-generation-guide and call check_theme_generation_readiness before using slug-specific tools.',
    mimeType: 'application/json',
    read: readThemeCatalogResource,
  },
  {
    name: 'theme-imported-nav-shell-css',
    uri: THEME_IMPORTED_NAV_SHELL_CSS_URI,
    title: 'Imported nav shell CSS (preview = public)',
    description:
      'Same CSS as public importedNavShell.css. Include in theme preview HTML (e.g. localhost:8081) so header flex matches post-import. Do not invent a preview-only stylesheet.',
    mimeType: 'text/css',
    read: readThemeImportedNavShellCssResource,
  },
];

/**
 * カタログ・ガイド・プレビュー CSS・ブリーフ等のリソースを登録する
 *
 * @param server MCP サーバー
 */
export function registerThemeMcpResources(server: McpServer): void {
  for (const resource of STATIC_THEME_MCP_RESOURCES) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
      },
      async () => {
        const content = resource.read();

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

  server.registerResource(
    'theme-brief',
    new ResourceTemplate(`${THEME_BRIEF_URI_PREFIX}{slug}`, {
      list: undefined,
    }),
    {
      title: 'Theme conversion brief',
      description: 'AI brief markdown for a theme slug',
      mimeType: 'text/markdown',
    },
    async (uri) => {
      const slug = parseBriefSlugFromUri(uri.href);
      const content = readThemeBriefResource(slug);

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
