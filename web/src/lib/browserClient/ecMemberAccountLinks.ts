/** 会員マイページ向け EC 導線フラグ */
import { apiGet } from '@/lib/browserClient/http';

/** GET /api/public/ec/member-account-links */
export type EcMemberAccountLinks = {
  shippingProfileLinkEnabled: boolean;
  orderHistoryLinkEnabled: boolean;
};

/**
 * マイページ EC 導線フラグ。ec OFF 時は null
 */
export async function fetchBrowserEcMemberAccountLinks(): Promise<EcMemberAccountLinks | null> {
  try {
    return await apiGet<EcMemberAccountLinks>(
      '/public/ec/member-account-links',
    );
  } catch {
    return null;
  }
}
