/** ホバー（title）で説明を出す ? アイコン */
export function EcAdminHelpTip({ text }: { text: string }) {
  return (
    <span
      className='inline-flex h-5 w-5 shrink-0 cursor-help items-center justify-center rounded-full border border-slate-300 text-xs font-semibold leading-none text-slate-500'
      title={text}
      tabIndex={0}
      aria-label={text}
    >
      ?
    </span>
  );
}
