/** ブラウザからの会員送付先プロフィール API */
import { apiGet, apiMutate } from '@/lib/browserClient/http';
import type { PublicEcMemberShippingProfile } from '@/lib/ecMemberShippingProfile';

/**
 * 送付先取得
 */
export async function fetchBrowserEcMemberShippingProfile(): Promise<PublicEcMemberShippingProfile> {
  return apiGet<PublicEcMemberShippingProfile>(
    '/public/ec/member/shipping-profile',
  );
}

/**
 * 送付先更新
 *
 * @param profile プロフィール（Wire camel）
 */
export async function updateBrowserEcMemberShippingProfile(
  profile: PublicEcMemberShippingProfile,
): Promise<PublicEcMemberShippingProfile> {
  const next = await apiMutate<PublicEcMemberShippingProfile>(
    'PUT',
    '/public/ec/member/shipping-profile',
    {
      name: profile.name,
      email: profile.email,
      shippingPostalCode: profile.shippingPostalCode,
      shippingAddressLine1: profile.shippingAddressLine1,
      shippingCountry: profile.shippingCountry,
    },
  );
  if (next === null) {
    throw new Error('empty shipping profile response');
  }

  return next;
}
