import {
  formPartMapsFromWire,
  formPartsWireFromMaps,
  getFormPartLabelValue,
  setFormPartLabelValue,
} from '@/components/admin/form-parts/formPartTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('formPartTranslatable', () => {
  /** OFF 時の list options を ja マップへ変換する */
  it('formPartMapsFromWire wraps plain label and options', () => {
    const maps = formPartMapsFromWire(
      [
        {
          fieldKey: 'type',
          partType: 'radio',
          label: '種別',
          required: true,
          options: ['A', 'B'],
        },
      ],
      'ja',
    );

    assert.deepEqual(maps.type?.label, { ja: '種別' });
    assert.deepEqual(maps.type?.options, { ja: ['A', 'B'] });
  });

  /** locale マップから編集中 locale の label を読む */
  it('getFormPartLabelValue reads edit locale', () => {
    const maps = {
      email: {
        label: { ja: 'メール', en: 'Email' },
        options: {},
      },
    };

    assert.equal(getFormPartLabelValue(maps, 'email', 'en'), 'Email');
  });

  /** 保存 Wire へ locale マップを変換する */
  it('formPartsWireFromMaps emits locale maps when enabled', () => {
    const parts = [
      {
        fieldKey: 'type',
        partType: 'radio' as const,
        label: '種別',
        required: true,
        options: ['A'],
      },
    ];
    const maps = {
      type: {
        label: { ja: '種別', en: 'Type' },
        options: { ja: ['A'], en: ['B'] },
      },
    };

    const wire = formPartsWireFromMaps(parts, maps, true, 'ja');
    assert.deepEqual(wire[0].label, { ja: '種別', en: 'Type' });
    assert.deepEqual(wire[0].options, { ja: ['A'], en: ['B'] });
  });

  /** label 更新は他 locale を保持する */
  it('setFormPartLabelValue keeps other locales', () => {
    const next = setFormPartLabelValue(
      { name: { label: { ja: '名前' }, options: {} } },
      'name',
      'en',
      'Name',
    );

    assert.equal(next.name?.label.ja, '名前');
    assert.equal(next.name?.label.en, 'Name');
  });
});
