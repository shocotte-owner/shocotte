'use client';

/**
 * 公開帳票の印刷ボタン
 */
export function PublicEcOrderDocumentPrintButton({ label }: { label: string }) {
  return (
    <button
      type='button'
      className='rounded border border-border bg-background px-4 py-2 text-sm font-medium print:hidden'
      onClick={() => window.print()}
    >
      {label}
    </button>
  );
}
