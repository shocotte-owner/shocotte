import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { TermRow, type Term } from '@/components/admin/TaxonomyTermRow';
import {
  AdminButton,
  AdminEmpty,
  AdminFieldError,
  AdminInput,
  AdminPanel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import {
  taxonomyNameMapToWire,
  type TaxonomyNameMap,
} from '@/lib/taxonomyTranslatable';
import { useState } from 'react';

/** ターム一覧 */
function TermList({
  terms,
  kind,
  onChanged,
  onError,
}: {
  terms: Term[];
  kind: 'categories' | 'tags';
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const { t } = useAdminI18n();

  if (terms.length === 0) {
    return <AdminEmpty message={t('ui.common.none')} />;
  }

  return (
    <ul className='space-y-2'>
      {terms.map((term) => (
        <TermRow
          key={term.id}
          term={term}
          kind={kind}
          onChanged={onChanged}
          onError={onError}
        />
      ))}
    </ul>
  );
}

/** カテゴリまたはタグの管理セクション */
export function TaxonomyTermSection({
  title,
  kind,
  terms,
  onChanged,
}: {
  title: string;
  kind: 'categories' | 'tags';
  terms: Term[];
  onChanged: () => void;
}) {
  const { t } = useAdminI18n();
  const { editLocale, i18nEnabled, primaryLocale } = useContentEditLocale();
  const [nameMap, setNameMap] = useState<TaxonomyNameMap>({});
  const [slug, setSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const name = nameMap[editLocale] ?? '';

  /** タームを追加 */
  async function add(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    setFieldErrors({});
    try {
      await apiMutate('POST', `/admin/taxonomy/${kind}`, {
        name: taxonomyNameMapToWire(nameMap, i18nEnabled, primaryLocale),
        slug: slug || undefined,
      });
      setNameMap({});
      setSlug('');
      storeAdminFlash(t('ui.flash.added'));
      onChanged();
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel title={title} className='space-y-3'>
      <TermList
        terms={terms}
        kind={kind}
        onChanged={onChanged}
        onError={setBanner}
      />
      <form onSubmit={add} className='grid gap-2' noValidate>
        <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
        <div>
          <AdminInput
            value={name}
            onChange={(e) => {
              setNameMap((prev) => ({
                ...prev,
                [editLocale]: e.target.value,
              }));
              clearFormFieldError(setFieldErrors, setBanner, 'name');
            }}
            placeholder={t('ui.common.name')}
            error={fieldErrors.name}
          />
          <AdminFieldError message={fieldErrors.name} />
        </div>
        <div>
          <AdminInput
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              clearFormFieldError(setFieldErrors, setBanner, 'slug');
            }}
            placeholder={t('ui.common.optionalSlug')}
            error={fieldErrors.slug}
          />
          <AdminFieldError message={fieldErrors.slug} />
        </div>
        <AdminButton type='submit' disabled={busy} className='w-full sm:w-auto'>
          {t('ui.common.add')}
        </AdminButton>
      </form>
    </AdminPanel>
  );
}
