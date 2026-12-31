<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Services\NavItemsTranslatableService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingWriteService;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/**
 * {@see NavItemsTranslatableService} の label 解決・検証
 */
final class NavItemsTranslatableServiceTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * 公開解決は訪問者 locale の label を返す
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_resolve_for_public_picks_visitor_locale_label(): void
    {
        $this->enablePublicI18n();

        $json = json_encode([
            [
                'type' => 'link',
                'label' => ['ja' => 'ホーム', 'en' => 'Home'],
                'href' => '/',
            ],
        ], JSON_THROW_ON_ERROR);

        $resolved = $this->app->make(NavItemsTranslatableService::class)
            ->resolveForPublic($json, 'en');

        self::assertSame(
            [['type' => 'link', 'label' => 'Home', 'href' => '/']],
            json_decode($resolved, true, 512, JSON_THROW_ON_ERROR),
        );
    }

    /**
     * 公開多言語 OFF 時は非主言語 locale マップを拒否する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_validate_rejects_non_primary_locale_when_disabled(): void
    {
        $json = json_encode([
            [
                'type' => 'link',
                'label' => ['en' => 'Home'],
                'href' => '/',
            ],
        ], JSON_THROW_ON_ERROR);

        $errors = $this->app->make(NavItemsTranslatableService::class)
            ->validateAdminSettings(['nav_items' => $json], new SettingSnapshot([]));

        self::assertArrayHasKey('nav_items', $errors);
        self::assertNotSame([], $errors['nav_items']);
    }

    /**
     * 単一言語 string label は従来どおり受理する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_validate_accepts_legacy_string_labels(): void
    {
        $json = json_encode([
            ['type' => 'link', 'label' => 'ホーム', 'href' => '/'],
            [
                'type' => 'dropdown',
                'label' => 'サイト情報',
                'children' => [
                    ['label' => 'このサイトについて', 'href' => '/about'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $errors = $this->app->make(NavItemsTranslatableService::class)
            ->validateAdminSettings(['nav_items' => $json], new SettingSnapshot([]));

        self::assertSame([], $errors);
    }
}
