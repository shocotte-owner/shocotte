<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Dto\FormPartDefinition;
use App\Domain\FormBuilder\Enums\FormPartType;
use App\Domain\FormBuilder\Services\FormPartsNormalizer;
use App\Domain\FormBuilder\Services\FormValidationRuleBuilder;
use PHPUnit\Framework\TestCase;

/**
 * FormBuilder ドメイン（Normalizer / RuleBuilder）
 */
class FormBuilderTest extends TestCase
{
    /** 空/null の form_parts は空配列（暗黙注入なし） */
    public function test_normalizer_returns_empty_array_when_empty(): void
    {
        $this->assertSame([], FormPartsNormalizer::normalize(null));
        $this->assertSame([], FormPartsNormalizer::normalize([]));
    }

    /** Wire 配列を FormPartDefinition に正規化する */
    public function test_normalizer_parses_wire_parts(): void
    {
        $parts = FormPartsNormalizer::normalize([
            [
                'fieldKey' => 'companyName',
                'partType' => 'input_text',
                'label' => '会社名',
                'required' => true,
            ],
            [
                'fieldKey' => 'inquiryType',
                'partType' => 'radio',
                'label' => '種別',
                'required' => false,
                'options' => ['一般', '採用'],
            ],
        ]);

        $this->assertCount(2, $parts);
        $this->assertSame('companyName', $parts[0]->fieldKey);
        $this->assertSame('inquiryType', $parts[1]->fieldKey);
        $this->assertSame(FormPartType::Radio, $parts[1]->partType);
        $this->assertSame(['一般', '採用'], $parts[1]->options);
    }

    /** snake キーだけではパーツにしない */
    public function test_normalizer_ignores_snake_keys(): void
    {
        $parts = FormPartsNormalizer::normalize([
            [
                'type' => 'input_text',
                'field_key' => 'name',
                'part_type' => 'input_text',
                'label' => '名前',
                'required' => true,
                'validation_regex' => '^[A-Z]+$',
            ],
        ]);

        $this->assertSame([], $parts);
    }

    /** 読み取り alias（text/email/select）を Wire slug に解決する */
    public function test_normalizer_maps_read_aliases_to_wire_slugs(): void
    {
        $parts = FormPartsNormalizer::normalize([
            [
                'fieldKey' => 'name',
                'partType' => 'text',
                'label' => '名前',
                'required' => true,
            ],
            [
                'fieldKey' => 'email',
                'partType' => 'email',
                'label' => 'メール',
                'required' => true,
            ],
            [
                'fieldKey' => 'type',
                'partType' => 'select',
                'label' => '種別',
                'required' => true,
                'options' => ['一般'],
            ],
        ]);

        $this->assertSame(FormPartType::InputText, $parts[0]->partType);
        $this->assertSame(FormPartType::InputEmail, $parts[1]->partType);
        $this->assertSame(FormPartType::Radio, $parts[2]->partType);
    }

    /** toPublicParts は Wire slug を出力する */
    public function test_to_public_parts_outputs_wire_slugs(): void
    {
        $public = FormPartsNormalizer::toPublicParts([
            [
                'fieldKey' => 'email',
                'partType' => 'email',
                'label' => 'メール',
                'required' => true,
            ],
            [
                'fieldKey' => 'code',
                'partType' => 'input_regex',
                'label' => 'コード',
                'required' => true,
                'validationRegex' => '^[A-Z]{3}$',
            ],
        ]);

        $this->assertSame('input_email', $public[0]['partType']);
        $this->assertSame('input_regex', $public[1]['partType']);
        $this->assertSame('^[A-Z]{3}$', $public[1]['validationRegex']);
        $this->assertFalse($public[1]['birthdate']);
    }

    /** datepicker の birthdate フラグを正規化する */
    public function test_normalizer_parses_datepicker_birthdate_flag(): void
    {
        $parts = FormPartsNormalizer::normalize([
            [
                'fieldKey' => 'birthday',
                'partType' => 'datepicker',
                'label' => '生年月日',
                'required' => true,
                'birthdate' => true,
            ],
            [
                'fieldKey' => 'visitDate',
                'partType' => 'datepicker',
                'label' => '来店日',
                'required' => false,
            ],
        ]);

        $this->assertTrue($parts[0]->birthdate);
        $this->assertFalse($parts[1]->birthdate);
        $this->assertTrue(FormPartsNormalizer::toPublicParts([
            [
                'fieldKey' => 'birthday',
                'partType' => 'datepicker',
                'label' => '生年月日',
                'required' => true,
                'birthdate' => true,
            ],
        ])[0]['birthdate']);
    }

    /** 必須 email パーツに email ルールが付く */
    public function test_rule_builder_email_required(): void
    {
        $rules = FormValidationRuleBuilder::build([
            new FormPartDefinition('email', FormPartType::InputEmail, 'メール', true),
        ]);

        $this->assertSame(['required', 'string', 'email', 'max:255'], $rules['email']);
    }

    /** radio パーツは options に in ルールが付く */
    public function test_rule_builder_radio_in_options(): void
    {
        $rules = FormValidationRuleBuilder::build([
            new FormPartDefinition('type', FormPartType::Radio, '種別', true, ['A', 'B']),
        ]);

        $this->assertContains('required', $rules['type']);
        $this->assertContains('string', $rules['type']);
    }

    /** checkbox パーツは string として検証する */
    public function test_rule_builder_checkbox_string(): void
    {
        $rules = FormValidationRuleBuilder::build([
            new FormPartDefinition('agree', FormPartType::Checkbox, '同意', true),
        ]);

        $this->assertSame(['required', 'string', 'max:1000'], $rules['agree']);
    }

    /** input_number パーツは numeric ルール */
    public function test_rule_builder_number_numeric(): void
    {
        $rules = FormValidationRuleBuilder::build([
            new FormPartDefinition('qty', FormPartType::InputNumber, '数量', true),
        ]);

        $this->assertSame(['required', 'numeric'], $rules['qty']);
    }

    /** input_regex パーツは regex ルール */
    public function test_rule_builder_regex_pattern(): void
    {
        $rules = FormValidationRuleBuilder::build([
            new FormPartDefinition(
                'code',
                FormPartType::InputRegex,
                'コード',
                true,
                null,
                '^[A-Z]+$',
            ),
        ]);

        $this->assertContains('required', $rules['code']);
        $this->assertContains('regex:/^[A-Z]+$/', $rules['code']);
    }
}
