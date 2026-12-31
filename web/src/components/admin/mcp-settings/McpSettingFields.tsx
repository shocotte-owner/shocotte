import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import {
  buildClaudeCodeMcpCommandExample,
  buildCodexMcpCommandExample,
  buildCursorMcpJsonExample,
  buildVsCodeMcpJsonExample,
  CONTENT_MCP_ALLOW_PUBLISH_KEY,
} from '@/components/admin/mcp-settings/mcpSettingKeys';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';
import { useMemo } from 'react';

/** 接続例 1 件分の見出しキー・本文・testid */
type McpExampleBlock = {
  headingKey:
    | 'ui.settings.mcpExampleCursorHeading'
    | 'ui.settings.mcpExampleClaudeCodeHeading'
    | 'ui.settings.mcpExampleCodexHeading'
    | 'ui.settings.mcpExampleVsCodeHeading';
  body: string;
  testId: string;
};

/**
 * 接続例のコードブロック
 *
 * @param heading 見出し
 * @param body 設定本文
 * @param testId data-testid
 */
function McpConnectionExample({
  heading,
  body,
  testId,
}: {
  heading: string;
  body: string;
  testId: string;
}) {
  return (
    <div className='space-y-2'>
      <h4 className='text-sm font-medium text-slate-700'>{heading}</h4>
      <pre
        className='max-h-80 overflow-auto rounded bg-slate-950 p-3 text-xs text-slate-100 whitespace-pre'
        data-testid={testId}
      >
        {body}
      </pre>
    </div>
  );
}

/** MCP の説明・接続例・公開許可 */
export function McpSettingFields({
  allowPublish,
  onChange,
  disabled,
  fieldErrors,
}: {
  allowPublish: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const examples = useMemo((): McpExampleBlock[] => {
    const origin =
      typeof window === 'undefined'
        ? 'https://example.com'
        : window.location.origin;

    return [
      {
        headingKey: 'ui.settings.mcpExampleCursorHeading',
        body: buildCursorMcpJsonExample(origin),
        testId: 'mcp-json-example-cursor',
      },
      {
        headingKey: 'ui.settings.mcpExampleClaudeCodeHeading',
        body: buildClaudeCodeMcpCommandExample(origin),
        testId: 'mcp-json-example-claude-code',
      },
      {
        headingKey: 'ui.settings.mcpExampleCodexHeading',
        body: buildCodexMcpCommandExample(origin),
        testId: 'mcp-json-example-codex',
      },
      {
        headingKey: 'ui.settings.mcpExampleVsCodeHeading',
        body: buildVsCodeMcpJsonExample(origin),
        testId: 'mcp-json-example-vscode',
      },
    ];
  }, []);

  return (
    <div className='space-y-8'>
      <div className='space-y-3 text-sm text-slate-600'>
        <p>{t('ui.settings.mcpOverview')}</p>
        <p>{t('ui.settings.mcpContentBody')}</p>
        <p>{t('ui.settings.mcpThemeBody')}</p>
      </div>

      <div className='space-y-6'>
        <div className='space-y-2'>
          <h3 className='text-sm font-medium text-slate-800'>
            {t('ui.settings.mcpJsonHeading')}
          </h3>
          <p className='text-sm text-slate-500'>
            {t('ui.settings.mcpJsonDescription')}
          </p>
        </div>
        {examples.map((example) => (
          <McpConnectionExample
            key={example.testId}
            heading={t(example.headingKey)}
            body={example.body}
            testId={example.testId}
          />
        ))}
      </div>

      <div>
        <AdminFlagSelect
          id='content-mcp-allow-publish'
          label={t('ui.settings.contentMcpAllowPublish')}
          value={allowPublish}
          onChange={(v) => onChange(CONTENT_MCP_ALLOW_PUBLISH_KEY, v)}
          disabled={disabled}
          error={settingFieldError(fieldErrors, CONTENT_MCP_ALLOW_PUBLISH_KEY)}
        />
        <p className='mt-1 text-sm text-slate-500'>
          {t('ui.settings.help.contentMcpAllowPublish')}
        </p>
      </div>
    </div>
  );
}
