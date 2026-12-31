import { sanitizeHtml } from '@/lib/html';
import { PublicFormView } from '@/themes/_shared/form/PublicFormView';
import type { FormPageProps } from '../contracts';

/** 公開フォームページ */
export async function FormPage({ form }: FormPageProps) {
  const bodyHtml = form.body ? await sanitizeHtml(form.body) : '';

  return (
    <div className='space-y-6'>
      <header className='space-y-3'>
        {form.eyebrow ? (
          <p className='text-xs font-medium tracking-wide text-muted'>
            {form.eyebrow}
          </p>
        ) : null}
        <h1 className='text-2xl font-bold'>{form.title}</h1>
        {bodyHtml ? (
          <div
            className='prose-theme max-w-none text-muted'
            dangerouslySetInnerHTML={{
              __html: bodyHtml,
            }}
          />
        ) : null}
      </header>
      <PublicFormView form={form} />
    </div>
  );
}
