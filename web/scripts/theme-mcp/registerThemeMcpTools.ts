/**
 * Shocotte テーマ MCP のツール登録
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod';
import {
  checkThemeGenerationReadiness,
  fetchThemeConversionContext,
  lintThemePartHtmlForMcp,
  listRegisteredThemesForMcp,
} from './handlers';
import { withThemeMcpToolRate } from './toolRate';

const THEME_GENERATION_SLUG = z
  .string()
  .describe(
    'New theme slug for import. Must NOT match a registered theme slug. Same slug as admin theme import.',
  );

/** テーマ MCP ツールをサーバーへ登録する */
export function registerThemeMcpTools(server: McpServer): void {
  server.registerTool(
    'list_registered_themes',
    {
      description:
        'Return all registered theme identifiers and display names from web/src/themes. Call before choosing a new slug for import.',
      inputSchema: {},
    },
    async () =>
      withThemeMcpToolRate('list_registered_themes', async () => {
        const themes = listRegisteredThemesForMcp();

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ themes }, null, 2),
            },
          ],
        };
      }),
  );

  server.registerTool(
    'check_theme_generation_readiness',
    {
      description:
        'CALL FIRST. Omit slug when the human has not chosen a theme identifier yet — returns questionForUser with registered themes and asks for a slug NOT in that list. Never guess or invent slugs.',
      inputSchema: {
        slug: z
          .string()
          .optional()
          .describe(
            'Theme identifier. Omit if unknown — tool returns questionForUser instead of proceeding.',
          ),
      },
    },
    async ({ slug }) =>
      withThemeMcpToolRate('check_theme_generation_readiness', async () => {
        const result = checkThemeGenerationReadiness(slug);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }),
  );

  server.registerTool(
    'fetch_theme_conversion_context',
    {
      description:
        'Return catalog + brief for a slug. catalog.binds is the complete CMS bind vocabulary. Part HTML must keep Tailwind visual classes, tokens, user-menu inner chrome, and inline SVG in the home html section. Only after check_theme_generation_readiness returns status=ready. Always generate theme.import.meta.json alongside part HTML. Set a short description plus coversMember and coversEc booleans; replace all placeholders.',
      inputSchema: {
        slug: THEME_GENERATION_SLUG,
      },
    },
    async ({ slug }) =>
      withThemeMcpToolRate('fetch_theme_conversion_context', async () => {
        const context = fetchThemeConversionContext(slug);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(context, null, 2),
            },
          ],
        };
      }),
  );

  server.registerTool(
    'lint_theme_part_html',
    {
      description:
        'Lint a single theme part HTML fragment against the part catalog',
      inputSchema: {
        slug: z
          .string()
          .describe(
            'Same slug as fetch_theme_conversion_context and admin import (must not be a registered theme slug)',
          ),
        partId: z.string().describe('Theme part id (e.g. layout.shell)'),
        html: z.string().describe('Part HTML to validate'),
      },
    },
    async ({ slug, partId, html }) =>
      withThemeMcpToolRate('lint_theme_part_html', async () => {
        const result = lintThemePartHtmlForMcp({ slug, partId, html });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }),
  );
}
