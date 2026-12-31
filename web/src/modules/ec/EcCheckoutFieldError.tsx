/**
 * 公開チェックアウトのフィールド下エラー
 *
 * @param message エラー文言（無ければ何も出さない）
 */
export function EcCheckoutFieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className='mt-1 text-sm text-red-600'>{message}</p>;
}
