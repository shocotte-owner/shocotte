<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Services\TranslatableOptionsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** translatable 選択肢の正規化と locale 解決 */
final class TranslatableOptionsServiceTest extends TestCase
{
    use RefreshDatabase;

    private TranslatableOptionsService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(TranslatableOptionsService::class);
    }

    /** OFF 時は options list を ja マップへ正規化する */
    public function test_normalize_wraps_list_when_disabled(): void
    {
        $this->assertSame(
            ['ja' => ['A', 'B']],
            $this->service->normalizeForStorage(['A', 'B']),
        );
    }

    /** ON 時は訪問者 locale で options を解決し、未入力はフォールバックへ落ちる */
    public function test_resolve_list_uses_visitor_locale_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = [
            'ja' => ['日本語A'],
            'en' => ['English A'],
        ];

        $this->assertSame(['English A'], $this->service->resolveList($stored, 'en'));
        $this->assertSame(['日本語A'], $this->service->resolveList(['ja' => ['日本語A']], 'en'));
    }

    /** 主言語とフォールバックが異なるとき、訪問者 locale 未入力はフォールバック list へ落ちる */
    public function test_resolve_list_falls_back_to_configured_fallback_locale(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'en',
            'public_fallback_locale' => 'ja',
        ]);

        $stored = ['ja' => ['日本語A'], 'en' => []];

        $this->assertSame(['日本語A'], $this->service->resolveList($stored, 'en'));
    }

    /** 公開多言語 OFF では主言語の選択肢だけ更新し、既存の他言語を残す */
    public function test_preserve_existing_locales_keeps_non_primary_when_disabled(): void
    {
        $preserved = $this->service->preserveExistingLocalesWhenDisabled(
            ['ja' => ['新しいA', '新しいB']],
            ['ja' => ['古いA'], 'en' => ['Old A']],
        );

        $this->assertSame(
            ['ja' => ['新しいA', '新しいB'], 'en' => ['Old A']],
            $preserved,
        );
    }

    /** 公開多言語 ON では送られたマップをそのまま返す */
    public function test_preserve_existing_locales_returns_incoming_when_enabled(): void
    {
        $this->enablePublicI18n();

        $this->assertSame(
            ['ja' => ['日本語だけ']],
            $this->service->preserveExistingLocalesWhenDisabled(
                ['ja' => ['日本語だけ']],
                ['ja' => ['古いA'], 'en' => ['Old A']],
            ),
        );
    }
}
