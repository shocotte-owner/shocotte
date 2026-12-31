/**
 * コンテンツ MCP の OAuth scope 早期ゲート（Web Tool）
 *
 * Core でも同じ scope を強制する（ここは Core を叩く前の拒否用）
 */
import { match } from 'ts-pattern';
import { contentMcpHasScope } from './requestContext';

/** コンテンツ MCP の OAuth scope */
export const McpContentScope = {
  Read: 'mcp:content:read',
  Write: 'mcp:content:write',
  Publish: 'mcp:content:publish',
} as const;

/**
 * MCP から送る status を publish scope でゲートする
 *
 * @param status 候補 status
 */
export function gateContentMcpStatus(status: string):
  | { ok: true; status: 'draft' | 'published' }
  | {
      ok: false;
      reason:
        'missing_publish_scope' | 'missing_write_scope' | 'invalid_status';
    } {
  if (status !== 'draft' && status !== 'published') {
    return { ok: false, reason: 'invalid_status' };
  }

  if (status === 'published') {
    if (!contentMcpHasScope(McpContentScope.Publish)) {
      return { ok: false, reason: 'missing_publish_scope' };
    }

    return { ok: true, status: 'published' };
  }

  if (!contentMcpHasScope(McpContentScope.Write)) {
    return { ok: false, reason: 'missing_write_scope' };
  }

  return { ok: true, status: 'draft' };
}

/**
 * 読み取り Tool に read scope を要求する
 */
export function assertContentMcpReadScope():
  { ok: true } | { ok: false; error: 'missing_read_scope' } {
  return match(contentMcpHasScope(McpContentScope.Read))
    .with(true, () => ({ ok: true as const }))
    .with(false, () => ({
      ok: false as const,
      error: 'missing_read_scope' as const,
    }))
    .exhaustive();
}
