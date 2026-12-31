'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import { useState } from 'react';

/**
 * 商品画像カルーセル（1枚表示。2枚以上のときだけ前後へ送る）
 *
 * @param urls 公開画像 URL（0〜3）
 * @param alt 画像の代替文
 * @param className テーマの枠 class
 */
export function PublicEcProductCarousel({
  urls,
  alt,
  className,
}: {
  urls: string[];
  alt: string;
  className?: string;
}) {
  const { t } = usePublicI18n();
  const [index, setIndex] = useState(0);
  if (urls.length === 0) {
    return null;
  }

  const current = urls[index] ?? urls[0];
  const showNav = urls.length > 1;

  return (
    <div className='relative'>
      {/* eslint-disable-next-line @next/next/no-img-element -- CMS メディア URL */}
      <img src={current} alt={alt} className={className} />
      {showNav ? (
        <>
          <button
            type='button'
            className='absolute top-1/2 left-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-border bg-background text-foreground'
            aria-label={t('ui.ec.productMediaPrevious')}
            onClick={() =>
              setIndex((currentIndex) =>
                currentIndex <= 0 ? urls.length - 1 : currentIndex - 1,
              )
            }
          >
            ‹
          </button>
          <button
            type='button'
            className='absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-border bg-background text-foreground'
            aria-label={t('ui.ec.productMediaNext')}
            onClick={() =>
              setIndex((currentIndex) =>
                currentIndex >= urls.length - 1 ? 0 : currentIndex + 1,
              )
            }
          >
            ›
          </button>
        </>
      ) : null}
    </div>
  );
}
