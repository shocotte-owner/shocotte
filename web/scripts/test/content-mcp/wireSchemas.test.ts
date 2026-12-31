import {
  CONTENT_CATEGORY_IDS_MAX,
  CONTENT_FORM_PARTS_MAX,
  CONTENT_HTML_BODY_MAX,
} from '@/lib/contentHtmlLimits';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  articleWriteSchema,
  pageWriteSchema,
} from '../../content-mcp/wireSchemas';

describe('content-mcp/wireSchemas limits', () => {
  /** body が上限を超えると拒否する */
  it('rejects article body over html limit', () => {
    const parsed = articleWriteSchema.safeParse({
      title: 'Demo',
      slug: 'demo',
      body: 'a'.repeat(CONTENT_HTML_BODY_MAX + 1),
      visibility: 'public',
    });

    assert.equal(parsed.success, false);
  });

  /** categoryIds が件数上限を超えると拒否する */
  it('rejects categoryIds over limit', () => {
    const parsed = articleWriteSchema.safeParse({
      title: 'Demo',
      slug: 'demo',
      visibility: 'public',
      categoryIds: Array.from(
        { length: CONTENT_CATEGORY_IDS_MAX + 1 },
        (_, i) => i + 1,
      ),
    });

    assert.equal(parsed.success, false);
  });

  /** formParts が件数上限を超えると拒否する */
  it('rejects formParts over limit', () => {
    const parts = Array.from(
      { length: CONTENT_FORM_PARTS_MAX + 1 },
      (_, i) => ({
        fieldKey: `field_${i}`,
        partType: 'input_text' as const,
        label: `Field ${i}`,
        required: false,
      }),
    );

    const parsed = pageWriteSchema.safeParse({
      title: 'Contact',
      slug: 'contact',
      visibility: 'public',
      pageType: 'form',
      formParts: parts,
    });

    assert.equal(parsed.success, false);
  });
});
