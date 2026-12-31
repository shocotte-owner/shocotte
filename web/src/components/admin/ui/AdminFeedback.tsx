/** 読み込み中 */
export function AdminLoading({ label }: { label: string }) {
  return <p className='text-sm text-slate-500'>{label}</p>;
}

/** 空状態 */
export function AdminEmpty({ message }: { message: string }) {
  return <p className='text-sm text-slate-500'>{message}</p>;
}
