import { coreFetchOrNull } from '@/lib/api';

/** 期間内のキャンペーンバナー。無いときは null */
export type PublicEcCampaignBanner = {
  imageUrl: string | null;
  text: string | null;
};

/**
 * 公開バナーを読む。期間外・未設定・取得失敗は null
 */
export async function fetchPublicEcCampaignBanner(): Promise<PublicEcCampaignBanner | null> {
  const data = await coreFetchOrNull<PublicEcCampaignBanner>(
    '/public/ec/campaign-banner',
  );
  if (data === null) {
    return null;
  }
  const text = data.text?.trim() ? data.text : null;
  const imageUrl = data.imageUrl?.trim() ? data.imageUrl : null;
  if (text === null && imageUrl === null) {
    return null;
  }

  return { imageUrl, text };
}
