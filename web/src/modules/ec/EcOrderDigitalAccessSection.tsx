import type { PublicEcOrderItem } from '@/lib/ecOrder';
import { sanitizeHtml } from '@/lib/html';

/**
 * shipped 以降のデジタル提供案内（サニタイズ済み HTML）
 *
 * @param items 注文明細
 * @param t     翻訳
 */
export async function EcOrderDigitalAccessSection({
  items,
  t,
}: {
  items: PublicEcOrderItem[];
  t: (key: string) => string;
}) {
  const digital = items.filter(
    (item) =>
      item.fulfillmentType === 'digital' &&
      typeof item.digitalAccessHtml === 'string' &&
      item.digitalAccessHtml.trim() !== '',
  );

  if (digital.length === 0) {
    return null;
  }

  const blocks = await Promise.all(
    digital.map(async (item) => ({
      key: `${item.productSlug}-${item.productId ?? 'x'}`,
      name: item.productName,
      html: await sanitizeHtml(item.digitalAccessHtml ?? ''),
    })),
  );

  return (
    <section className='space-y-3'>
      <h2 className='text-lg font-semibold'>
        {t('ui.ec.digitalAccessHeading')}
      </h2>
      <ul className='space-y-4'>
        {blocks.map((block) => (
          <li
            key={block.key}
            className='rounded border border-border px-4 py-3 text-sm'
          >
            <p className='mb-2 font-medium'>{block.name}</p>
            <div
              className='prose prose-sm max-w-none'
              dangerouslySetInnerHTML={{ __html: block.html }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
