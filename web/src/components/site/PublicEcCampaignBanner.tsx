import { fetchPublicEcCampaignBanner } from '@/lib/ecCampaignBanner';

/**
 * キャンペーンバナー。期間内かつ中身があるときだけ枠を出す
 *
 * @param className テーマの枠 class
 */
export async function PublicEcCampaignBanner({
  className,
}: {
  className?: string;
}) {
  const banner = await fetchPublicEcCampaignBanner();
  if (banner === null) {
    return null;
  }

  return (
    <div className={className}>
      {banner.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL
        <img src={banner.imageUrl} alt='' className='w-full object-contain' />
      ) : null}
      {banner.text ? <p>{banner.text}</p> : null}
    </div>
  );
}
