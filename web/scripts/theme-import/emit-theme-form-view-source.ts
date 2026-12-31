/**
 * FormView.tsx クライアントソース生成
 */
import { formViewExportNameFromSlug } from './catalog';
import { buildFormViewI18nPreamble } from './emit-theme-i18n-preamble';
import { indentJsxBody } from './emit-theme-indent';

/**
 * form の className を読む
 *
 * @param jsx 変換済み form JSX
 */
function formViewFrameClass(jsx: string): string {
  const match = jsx.match(/<form\b[^>]*\bclassName="([^"]*)"/);

  return match?.[1] ?? '';
}

/**
 * 送信後の枠 class（列指定を残し、間隔が無ければ space-y-4）
 *
 * @param frame form の class
 */
function submittedFrameClass(frame: string): string {
  if (frame === '') {
    return 'space-y-4';
  }

  if (/(^|\s)space-y-/.test(frame)) {
    return frame;
  }

  return `${frame} space-y-4`;
}

/**
 * 項目が無いときの JSX
 *
 * @param frame form の class
 */
function emptyFormJsx(frame: string): string {
  const message = `<p className="text-muted">{t('ui.form.empty')}</p>`;
  if (frame === '') {
    return `    ${message}`;
  }

  return `    <div className=${JSON.stringify(frame)}>
      ${message}
    </div>`;
}

/**
 * FormView.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param formViewJsx 変換済み form JSX
 */
export function buildFormViewSource(slug: string, formViewJsx: string): string {
  const exportName = formViewExportNameFromSlug(slug);
  const i18n = buildFormViewI18nPreamble(
    `${formViewJsx}\n{t('ui.form.empty')}`,
    slug,
  );
  const partFieldImport = formViewJsx.includes('PublicFormPartField')
    ? "import { PublicFormPartField } from '@/components/site/public-form/PublicFormPartField';\n"
    : '';
  const frame = formViewFrameClass(formViewJsx);
  const submittedClass = JSON.stringify(submittedFrameClass(frame));

  return `'use client';

import { AuthFormAlerts } from '@/components/auth/AuthFormFields';
import { formAlertBanner } from '@/lib/formAlertBanner';
import type { PublicFormData } from '@/lib/types';
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import Link from 'next/link';
import { usePublicForm } from '@/themes/_shared/form/usePublicForm';
${i18n.imports}${partFieldImport}
/** ${slug} テーマの公開フォーム UI */
export function ${exportName}({ form }: { form: PublicFormData }) {
${i18n.setup}  const {
    values,
    banner,
    fieldErrors,
    busy,
    sentMessage,
    isEmpty,
    isSubmitted,
    submit,
    setValue,
  } = usePublicForm(form);

  if (isEmpty) {
    return (
${emptyFormJsx(frame)}
    );
  }

  if (isSubmitted) {
    return (
      <div className=${submittedClass}>
        <p>{sentMessage}</p>
        <LocalizedPublicLink href="/" className="text-accent hover:underline">
          {t('ui.common.backToTop')}
        </LocalizedPublicLink>
      </div>
    );
  }

  return (
${indentJsxBody(formViewJsx, 4)}
  );
}
`;
}
