/** アラートバナーのトーン */
export type AlertTone = 'success' | 'error' | 'info' | 'warning';

const TONE_CLASS: Record<AlertTone, string> = {
  success: 'bg-green-50 text-green-800 border-green-200',
  error: 'bg-red-50 text-red-800 border-red-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
};

const TONE_LABEL: Partial<Record<AlertTone, string>> = {
  success: '成功',
  error: 'エラー',
};

const TONE_A11Y: Record<
  AlertTone,
  { role: 'status' | 'alert'; ariaLive: 'polite' | 'assertive' }
> = {
  success: { role: 'status', ariaLive: 'polite' },
  error: { role: 'alert', ariaLive: 'assertive' },
  info: { role: 'status', ariaLive: 'polite' },
  warning: { role: 'alert', ariaLive: 'assertive' },
};

/** トーン別のアラートバナー（Client Component から import して使う。Server から関数 props を渡さない） */
export function AlertBanner({
  tone,
  message,
  onDismiss,
  labels,
  dismissLabel = '閉じる',
  detail,
}: {
  tone: AlertTone;
  message: string;
  onDismiss?: () => void;
  /** tone 見出しラベルの上書き（i18n 用）。未指定はデフォルト日本語 */
  labels?: Partial<Record<AlertTone, string>>;
  /** 閉じるボタンの aria-label（i18n 用） */
  dismissLabel?: string;
  /** 補足行（flash 時刻等） */
  detail?: string;
}) {
  const label = labels?.[tone] ?? TONE_LABEL[tone];
  const a11y = TONE_A11Y[tone];

  return (
    <div
      className={`rounded border px-3 py-2 text-sm flex items-start justify-between gap-2 ${TONE_CLASS[tone]}`}
      role={a11y.role}
      aria-live={a11y.ariaLive}
    >
      <div className='flex-1 min-w-0'>
        {label ? (
          <>
            <p className='font-semibold'>{label}</p>
            <p className='mt-0.5'>{message}</p>
            {detail ? (
              <p className='mt-1 text-xs opacity-80'>{detail}</p>
            ) : null}
          </>
        ) : (
          <span>{message}</span>
        )}
      </div>
      {onDismiss && (
        <button
          type='button'
          onClick={onDismiss}
          className='shrink-0 opacity-70 hover:opacity-100'
          aria-label={dismissLabel}
        >
          ×
        </button>
      )}
    </div>
  );
}
