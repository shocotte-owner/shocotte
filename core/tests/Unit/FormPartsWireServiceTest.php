<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Services\FormPartsWireService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** form_parts の Wire ↔ 保存形変換 */
final class FormPartsWireServiceTest extends TestCase
{
    use RefreshDatabase;

    private FormPartsWireService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(FormPartsWireService::class);
    }

    /** OFF 時は label / options を ja マップへ正規化する */
    public function test_normalize_wire_wraps_plain_values_when_disabled(): void
    {
        $stored = $this->service->normalizeWireForStorage([
            [
                'fieldKey' => 'type',
                'partType' => 'radio',
                'label' => '種別',
                'options' => ['A', 'B'],
            ],
        ]);

        $this->assertSame(['ja' => '種別'], $stored[0]['label']);
        $this->assertSame(['ja' => ['A', 'B']], $stored[0]['options']);
    }

    /** ON 時は locale マップをそのまま保存する */
    public function test_normalize_wire_keeps_locale_maps_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $wire = [
            'label' => ['ja' => '日本語', 'en' => 'English'],
            'options' => [
                'ja' => ['A'],
                'en' => ['B'],
            ],
        ];

        $stored = $this->service->normalizeWireForStorage([$wire]);

        $this->assertSame($wire['label'], $stored[0]['label']);
        $this->assertSame($wire['options'], $stored[0]['options']);
    }

    /** OFF 中に選択肢が空でも、保存済みの他言語の選択肢は残る */
    public function test_preserve_keeps_other_locale_options_when_primary_options_are_empty(): void
    {
        $incoming = $this->service->normalizeWireForStorage([
            [
                'fieldKey' => 'plan',
                'partType' => 'radio',
                'label' => 'プラン',
                'options' => null,
            ],
        ]);

        $preserved = $this->service->preserveExistingLocalesWhenDisabled($incoming, [
            [
                'fieldKey' => 'plan',
                'partType' => 'radio',
                'label' => ['ja' => 'プラン', 'en' => 'Plan'],
                'options' => ['ja' => ['基本'], 'en' => ['Basic']],
            ],
        ]);

        $this->assertSame(['ja' => 'プラン', 'en' => 'Plan'], $preserved[0]['label']);
        $this->assertSame(
            ['ja' => [], 'en' => ['Basic']],
            $preserved[0]['options'],
        );
    }

    /** OFF 時は管理 Wire へ主言語の 1 値を返す */
    public function test_format_stored_returns_primary_strings_when_disabled(): void
    {
        $wire = $this->service->formatStoredForAdminWire([
            [
                'label' => ['ja' => '種別', 'en' => 'Type'],
                'options' => ['ja' => ['一般'], 'en' => ['General']],
            ],
        ]);

        $this->assertSame('種別', $wire[0]['label']);
        $this->assertSame(['一般'], $wire[0]['options']);
    }
}
