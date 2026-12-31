/**
 * Mailpit API（開発用メールキャッチャ）
 * make test-e2e は E2E_MAILPIT_URL を渡す。未設定時は MAILPIT_UI_PORT（make/config）に合わせる
 */
const mailpitBase =
  process.env.E2E_MAILPIT_URL ??
  `http://127.0.0.1:${process.env.MAILPIT_UI_PORT ?? '8025'}`;

/** Mailpit メッセージ要約 */
export interface MailpitMessageSummary {
  ID: string;
  To: { Address: string }[];
  Subject: string;
}

/** Mailpit メッセージ詳細 */
export interface MailpitMessage {
  ID: string;
  Subject: string;
  Text: string;
  HTML: string;
}

/**
 * Mailpit の受信箱を空にする
 */
export async function clearMailpit(): Promise<void> {
  await fetch(`${mailpitBase}/api/v1/messages`, { method: 'DELETE' });
}

/**
 * 宛先メールアドレスの最新メッセージを待つ
 */
export async function waitForMailTo(
  address: string,
  timeoutMs = 20_000,
): Promise<MailpitMessage> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const listRes = await fetch(`${mailpitBase}/api/v1/messages`);
    const list = (await listRes.json()) as {
      messages: MailpitMessageSummary[];
    };
    const hit = list.messages.find((m) =>
      m.To.some((t) => t.Address.toLowerCase() === address.toLowerCase()),
    );
    if (hit) {
      const detailRes = await fetch(`${mailpitBase}/api/v1/message/${hit.ID}`);
      return (await detailRes.json()) as MailpitMessage;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Mailpit: no message for ${address} within ${timeoutMs}ms`);
}

/**
 * メール本文から最初の http(s) URL を取り出す
 */
export function extractFirstUrl(body: string): string {
  const match = body.match(/https?:\/\/[^\s"'<>]+/);
  if (!match) {
    throw new Error('No URL found in mail body');
  }
  return match[0].replace(/&amp;/g, '&');
}
