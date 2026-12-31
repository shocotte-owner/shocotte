'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { PublicEcMemberShippingProfile } from '@/lib/ecMemberShippingProfile';
import { publicHref } from '@/lib/publicHref';
import { EcCheckoutShippingAddressFields } from '@/modules/ec/EcCheckoutShippingAddressFields';
import { EcShippingProfileContactFields } from '@/modules/ec/EcShippingProfileContactFields';
import { useEcShippingProfilePage } from '@/modules/ec/useEcShippingProfilePage';
import Link from 'next/link';
import { match } from 'ts-pattern';

/** 送付先ページへの参照元（戻りリンク用） */
export type EcShippingProfileFrom = 'checkout' | 'account';

/**
 * 参照元に応じた戻りリンク（無いときは null）
 *
 * @param from       参照元
 * @param publicI18n locale 付き href 用
 * @param t          翻訳
 */
function shippingFromBackLink(
  from: EcShippingProfileFrom | null,
  publicI18n: ReturnType<typeof usePublicI18n>,
  t: (key: string) => string,
) {
  return match(from)
    .with('checkout', () => (
      <Link
        href={publicHref('/shop/checkout', publicI18n)}
        className='text-sm text-accent hover:underline'
      >
        {t('ui.ec.backToCheckout')}
      </Link>
    ))
    .with('account', () => (
      <Link
        href={publicHref('/member/account', publicI18n)}
        className='text-sm text-accent hover:underline'
      >
        {t('ui.ec.backToMemberAccount')}
      </Link>
    ))
    .with(null, () => null)
    .exhaustive();
}

/**
 * 会員送付先プロフィール編集（/shop/shipping）
 *
 * @param initialProfile SSR 時点のプロフィール
 * @param from           参照元（レジ／マイページのときだけ戻りリンク）
 */
export function EcShippingProfilePageClient({
  initialProfile,
  from = null,
}: {
  initialProfile: PublicEcMemberShippingProfile;
  from?: EcShippingProfileFrom | null;
}) {
  const publicI18n = usePublicI18n();
  const { t } = publicI18n;
  const {
    profile,
    setProfile,
    pending,
    error,
    fieldErrors,
    clearFieldError,
    saved,
    handleSave,
  } = useEcShippingProfilePage(initialProfile, t);

  return (
    <div className='mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6'>
      <header className='space-y-2'>
        <h1 className='text-2xl font-bold'>
          {t('ui.ec.shippingProfileTitle')}
        </h1>
        <p className='text-sm text-muted'>{t('ui.ec.shippingProfileLead')}</p>
        <p className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-4'>
          {shippingFromBackLink(from, publicI18n, t)}
          <Link
            href={publicHref('/shop/orders', publicI18n)}
            className='text-sm text-accent hover:underline'
          >
            {t('ui.ec.backToOrderHistory')}
          </Link>
          <Link
            href={publicHref('/shop', publicI18n)}
            className='text-sm text-accent hover:underline'
          >
            {t('ui.ec.backToShop')}
          </Link>
        </p>
      </header>
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
      {saved ? (
        <p className='text-sm text-accent'>{t('ui.ec.shippingProfileSaved')}</p>
      ) : null}
      <form
        onSubmit={(e) => {
          void handleSave(e);
        }}
        className='space-y-6'
      >
        <EcShippingProfileContactFields
          profile={profile}
          disabled={pending}
          fieldErrors={fieldErrors}
          onProfileChange={setProfile}
          onClearFieldError={clearFieldError}
        />
        <EcCheckoutShippingAddressFields
          draft={profile}
          postalLookupAvailable={profile.postalLookupAvailable}
          defaultCountryCode={profile.defaultCountryCode}
          shippingCountryOptions={profile.shippingCountryOptions}
          disabled={pending}
          fieldErrors={fieldErrors}
          onDraftChange={(shipping) => {
            setProfile({
              ...profile,
              shippingPostalCode: shipping.shippingPostalCode,
              shippingAddressLine1: shipping.shippingAddressLine1,
              shippingCountry: shipping.shippingCountry,
            });
          }}
          onClearFieldError={clearFieldError}
        />
        <button
          type='submit'
          disabled={pending}
          className='w-full rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-60 sm:w-auto'
        >
          {pending
            ? t('ui.ec.shippingProfileSaving')
            : t('ui.ec.shippingProfileSave')}
        </button>
      </form>
    </div>
  );
}
