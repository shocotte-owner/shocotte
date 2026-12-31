<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Services\FormPartsNormalizer;
use Tests\TestCase;

/**
 * FormPartsNormalizer の ui.* 焼き付きラベル解決（禁止・境界）
 *
 * {@see FormBuilderTest} は pure PHPUnit のため translator 経路はここに置く
 */
final class FormPartsNormalizerResolveLabelsTest extends TestCase
{
    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        app()->setLocale('ja');
    }

    /** 既知の ui.formParts.defaults.* は翻訳し、他フィールドは維持する */
    public function test_resolve_wire_part_labels_translates_known_defaults(): void
    {
        $resolved = FormPartsNormalizer::resolveWirePartLabels([
            [
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => 'ui.formParts.defaults.name',
                'required' => true,
                'options' => null,
            ],
        ]);

        $this->assertSame('お名前', $resolved[0]['label']);
        $this->assertSame('name', $resolved[0]['fieldKey']);
        $this->assertSame('input_text', $resolved[0]['partType']);
        $this->assertTrue($resolved[0]['required']);
    }

    /** 未知の ui.* キーは空にせずそのまま残す（禁止: 空文字化） */
    public function test_resolve_wire_part_labels_keeps_unknown_ui_keys(): void
    {
        $resolved = FormPartsNormalizer::resolveWirePartLabels([
            [
                'fieldKey' => 'x',
                'partType' => 'input_text',
                'label' => 'ui.unknown.foo',
                'required' => false,
            ],
        ]);

        $this->assertSame('ui.unknown.foo', $resolved[0]['label']);
    }

    /** 既に日本語の label は二重翻訳しない */
    public function test_resolve_wire_part_labels_leaves_japanese_labels_untouched(): void
    {
        $resolved = FormPartsNormalizer::resolveWirePartLabels([
            [
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => 'お名前',
                'required' => true,
            ],
        ]);

        $this->assertSame('お名前', $resolved[0]['label']);
    }

    /** ui. 以外・空文字は触らない */
    public function test_resolve_wire_part_labels_ignores_non_ui_and_empty_labels(): void
    {
        $resolved = FormPartsNormalizer::resolveWirePartLabels([
            [
                'fieldKey' => 'a',
                'partType' => 'input_text',
                'label' => '会社名',
                'required' => true,
            ],
            [
                'fieldKey' => 'b',
                'partType' => 'input_text',
                'label' => '',
                'required' => false,
            ],
        ]);

        $this->assertSame('会社名', $resolved[0]['label']);
        $this->assertSame('', $resolved[1]['label']);
    }

    /** 非配列要素は落とさずパススルーする */
    public function test_resolve_wire_part_labels_passthrough_non_array_items(): void
    {
        $resolved = FormPartsNormalizer::resolveWirePartLabels([
            'x',
            [
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => 'ui.formParts.defaults.name',
                'required' => true,
            ],
        ]);

        $this->assertSame('x', $resolved[0]);
        $this->assertSame('お名前', $resolved[1]['label']);
    }

    /** toPublicParts（読取正規化）でも焼き込みキーを翻訳する */
    public function test_to_public_parts_resolves_baked_i18n_labels(): void
    {
        $public = FormPartsNormalizer::toPublicParts([
            [
                'fieldKey' => 'email',
                'partType' => 'input_email',
                'label' => 'ui.formParts.defaults.email',
                'required' => true,
            ],
        ]);

        $this->assertCount(1, $public);
        $this->assertSame('メールアドレス', $public[0]['label']);
        $this->assertSame('input_email', $public[0]['partType']);
    }

    /** form_parts が無い属性はそのまま返す */
    public function test_resolve_labels_in_attributes_leaves_pages_without_parts(): void
    {
        $attributes = ['title' => 'About', 'slug' => 'about'];

        $this->assertSame(
            $attributes,
            FormPartsNormalizer::resolveLabelsInAttributes($attributes),
        );
    }

    /** 属性マップの form_parts を翻訳する */
    public function test_resolve_labels_in_attributes_translates_form_parts(): void
    {
        $resolved = FormPartsNormalizer::resolveLabelsInAttributes([
            'title' => 'Contact',
            'form_parts' => [[
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => 'ui.formParts.defaults.name',
                'required' => true,
            ]],
        ]);

        $this->assertSame('Contact', $resolved['title']);
        $this->assertSame('お名前', $resolved['form_parts'][0]['label']);
    }
}
