import type { RefObject } from 'react';

/** モジュール zip アップロード入力 */
export function AdminModuleUploadInput({
  inputRef,
  disabled,
  label,
  ariaLabel,
  onSelect,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  disabled: boolean;
  label: string;
  ariaLabel: string;
  onSelect: (file: File) => void;
}) {
  return (
    <label className='cursor-pointer'>
      <span className='inline-flex w-full items-center justify-center rounded border border-slate-400 bg-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-300 sm:w-auto'>
        {label}
      </span>
      <input
        ref={inputRef}
        type='file'
        accept='.zip,application/zip'
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelect(file);
          }
        }}
        className='hidden'
        aria-label={ariaLabel}
        data-testid='admin-modules-upload-input'
      />
    </label>
  );
}
