/**
 * Core resource-token validate 200 応答の識別子読取（token は扱わない）
 */

/** validate 成功時の識別子 */
export type McpValidationIdentity = {
  scopes: string[];
  userId: string;
  clientId: string;
  grantId: string | null;
  resource: string;
};

/**
 * 検証 200 応答から監査・rate 用の識別子を読む
 *
 * @param validation Core 検証 Response
 */
export async function readValidationIdentity(
  validation: Response,
): Promise<McpValidationIdentity | null> {
  try {
    const body: unknown = await validation.json();
    if (typeof body !== 'object' || body === null) {
      return null;
    }

    return parseValidationIdentityBody(body as Record<string, unknown>);
  } catch {
    return null;
  }
}

/**
 * validate JSON から識別子を組む
 *
 * @param record Core 200 本文
 */
function parseValidationIdentityBody(
  record: Record<string, unknown>,
): McpValidationIdentity | null {
  const userId = nonEmptyString(record.userId);
  const clientId = nonEmptyString(record.clientId);
  const resource = nonEmptyString(record.resource);
  if (userId === null || clientId === null || resource === null) {
    return null;
  }

  return {
    scopes: stringList(record.scopes),
    userId,
    clientId,
    grantId: nonEmptyString(record.grantId),
    resource,
  };
}

/**
 * 非空文字列だけ通す
 *
 * @param value 未知値
 */
function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * 文字列配列だけ通す
 *
 * @param value 未知値
 */
function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (entry): entry is string => typeof entry === 'string' && entry !== '',
  );
}
