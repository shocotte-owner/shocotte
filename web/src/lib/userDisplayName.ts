/** ユーザー表示名（名前未設定時はメールのローカル部） */
export function userDisplayName(
  name: string | null | undefined,
  email: string,
): string {
  const trimmed = name?.trim() ?? '';
  if (trimmed !== '') {
    return trimmed;
  }

  const at = email.indexOf('@');
  if (at <= 0) {
    return email;
  }

  return email.slice(0, at);
}
