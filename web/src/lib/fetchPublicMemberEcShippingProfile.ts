/** 会員送付先プロフィールの SSR 取得 */
import { ApiError, coreFetch } from '@/lib/api';
import type { PublicEcMemberShippingProfile } from '@/lib/ecMemberShippingProfile';

/**
 * 自分の送付先。未認証・会員 OFF・ec OFF は null
 */
export async function fetchPublicMemberEcShippingProfile(): Promise<PublicEcMemberShippingProfile | null> {
  try {
    return await coreFetch<PublicEcMemberShippingProfile>(
      '/public/ec/member/shipping-profile',
    );
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      return null;
    }
    if (e instanceof ApiError && e.status === 404) {
      return null;
    }
    throw e;
  }
}
