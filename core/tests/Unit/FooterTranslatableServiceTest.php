<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Services\FooterLinkColumnsTranslatableService;
use App\Domain\PublicSite\Services\FooterSettingsTranslatableService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\PublicSiteFooterSettingKey;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/**
 * {@see FooterLinkColumnsTranslatableService} と {@see FooterSettingsTranslatableService} の解決・検証
 */
final class FooterTranslatableServiceTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * link columns の公開解決は訪問者 locale の title / label を返す
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_resolve_link_columns_picks_visitor_locale(): void
    {
        $this->enablePublicI18n();

        $json = json_encode([
            [
                'title' => ['ja' => 'サービス', 'en' => 'Services'],
                'links' => [
                    [
                        'label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
                        'href' => '/contact',
                    ],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $resolved = $this->app->make(FooterLinkColumnsTranslatableService::class)
            ->resolveForPublic($json, 'en');

        self::assertSame(
            [
                [
                    'title' => 'Services',
                    'links' => [
                        ['label' => 'Contact', 'href' => '/contact'],
                    ],
                ],
            ],
            json_decode($resolved, true, 512, JSON_THROW_ON_ERROR),
        );
    }

    /**
     * フッター HTML の公開解決は訪問者 locale を返す
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     * @throws JsonException JSON encode failed.
     */
    public function test_resolve_stored_html_picks_visitor_locale(): void
    {
        $this->enablePublicI18n();

        $html = json_encode([
            'ja' => '<p>日本語</p>',
            'en' => '<p>English</p>',
        ], JSON_THROW_ON_ERROR);

        $service = $this->app->make(FooterSettingsTranslatableService::class);
        self::assertSame('<p>English</p>', $service->resolveStoredHtml($html, 'en'));
        self::assertSame('<p>日本語</p>', $service->resolveStoredHtml($html, 'ja'));
    }

    /**
     * 公開多言語 OFF 時は非主言語 link columns を拒否する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_validate_rejects_non_primary_locale_in_link_columns_when_disabled(): void
    {
        $json = json_encode([
            [
                'title' => ['en' => 'Services'],
                'links' => [
                    ['label' => 'Contact', 'href' => '/contact'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $errors = $this->app->make(FooterSettingsTranslatableService::class)
            ->validateAdminSettings([
                PublicSiteFooterSettingKey::LinkColumns->value => $json,
            ], new SettingSnapshot([]));

        self::assertArrayHasKey(PublicSiteFooterSettingKey::LinkColumns->value, $errors);
        self::assertNotSame([], $errors[PublicSiteFooterSettingKey::LinkColumns->value]);
    }

    /**
     * 単一言語 string label / title は従来どおり受理する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_validate_accepts_legacy_string_footer_values(): void
    {
        $columns = json_encode([
            [
                'title' => 'サービス',
                'links' => [
                    ['label' => 'お問い合わせ', 'href' => '/contact'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $errors = $this->app->make(FooterSettingsTranslatableService::class)
            ->validateAdminSettings([
                PublicSiteFooterSettingKey::LinkColumns->value => $columns,
                PublicSiteFooterSettingKey::DescriptionHtml->value => '<p>説明</p>',
                PublicSiteFooterSettingKey::CopyrightHtml->value => '<p>©</p>',
            ], new SettingSnapshot([]));

        self::assertSame([], $errors);
    }
}
