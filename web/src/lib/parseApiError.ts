import { fieldErrorsFromLaravel } from './validationErrors';

/** parseApiError の戻り値 */
export interface ParsedApiError {
  status: number;
  banner: string;
  fieldErrors: Record<string, string>;
}

const DEFAULT_MESSAGES: Record<number, string> = {
  419: 'ページの有効期限が切れました。再読み込みしてからもう一度お試しください。',
  429: '操作が多すぎます。しばらく待ってからお試しください。',
  500: '処理に失敗しました。しばらくしてからもう一度お試しください。',
  503: '只今ご利用いただけません。しばらくしてからお試しください。',
};

/** レスポンスボディを JSON として読み取る（失敗時は null） */
async function readJsonBody(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * ステータス・フィールドエラー・API メッセージからバナー文言を決定する
 *
 * 500 系の未処理例外は body.message に SQL 等が入り得るため使わない。
 * 503 はメンテ案内など意図した文言だけ許可する
 */
function resolveErrorBanner(
  res: Response,
  fieldErrors: Record<string, string>,
  body: { message?: unknown },
): string {
  // フィールド下未配線の画面でも内容が分かるよう、先頭のフィールドエラーをバナーに出す。
  // 要約バナーにしたい画面は表示側で差し替える（PageForm など）。
  const firstField = Object.values(fieldErrors)[0];
  if (firstField) {
    return firstField;
  }

  if (res.status >= 500 && res.status !== 503) {
    return DEFAULT_MESSAGES[500];
  }

  const apiMessage =
    typeof body.message === 'string' && body.message.length > 0
      ? body.message
      : undefined;

  if (apiMessage) {
    return apiMessage;
  }
  if (res.status === 422) {
    return '入力内容を確認してください。';
  }
  return (
    DEFAULT_MESSAGES[res.status] ?? `リクエストに失敗しました（${res.status}）`
  );
}

/** fetch 応答からユーザー向けエラーを抽出する */
export async function parseApiError(res: Response): Promise<ParsedApiError> {
  const data = await readJsonBody(res);
  const body =
    data !== null && typeof data === 'object'
      ? (data as { message?: unknown; errors?: Record<string, string[]> })
      : {};

  const fieldErrors = fieldErrorsFromLaravel(body.errors);
  const banner = resolveErrorBanner(res, fieldErrors, body);

  return { status: res.status, banner, fieldErrors };
}
