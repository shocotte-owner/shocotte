<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Enums\TopSectionType;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\TopSectionsSettingKey;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/** TOP セクション JSON の解析と管理保存検証 */
final class TopSectionsServiceTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 空配列は合法で、記事セクションなし */
    public function test_empty_array_is_valid_and_has_no_articles(): void
    {
        $service = app(TopSectionsService::class);
        $sections = $service->parseLenient('[]');

        self::assertSame([], $sections);
        self::assertFalse($service->containsArticles($sections));
        self::assertSame([], $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => '[]',
        ]));
    }

    /** html と articles を合法に読める
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_parses_html_and_articles_sections(): void
    {
        $service = app(TopSectionsService::class);
        $json = json_encode([
            ['id' => 'html-1', 'type' => 'html', 'bodyHtml' => '<p>本文</p>'],
            ['id' => 'news-1', 'type' => 'articles', 'limit' => 5],
        ], JSON_THROW_ON_ERROR);

        $sections = $service->parseLenient($json);

        self::assertCount(2, $sections);
        self::assertSame(TopSectionType::Html, $sections[0]->type);
        self::assertSame('<p>本文</p>', $sections[0]->bodyHtml);
        self::assertSame(TopSectionType::Articles, $sections[1]->type);
        self::assertSame(5, $sections[1]->limit);
        self::assertSame(5, $service->articlesDisplayLimit($sections));
        self::assertTrue($service->containsArticles($sections));
    }

    /** limit 省略時は既定件数
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_articles_limit_defaults_when_omitted(): void
    {
        $service = app(TopSectionsService::class);
        $json = json_encode([
            ['id' => 'news-1', 'type' => 'articles'],
        ], JSON_THROW_ON_ERROR);

        $sections = $service->parseLenient($json);

        self::assertNull($sections[0]->limit);
        self::assertSame(20, $service->articlesDisplayLimit($sections));
        self::assertSame([], $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => $json,
        ]));
    }

    /** 許可外 limit は保存できない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_articles_invalid_limit_is_rejected(): void
    {
        $service = app(TopSectionsService::class);
        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => json_encode([
                ['id' => 'news-1', 'type' => 'articles', 'limit' => 0],
            ], JSON_THROW_ON_ERROR),
        ]);

        self::assertNotSame([], $errors);
    }

    /** html セクションの bodyHtml だけを返す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_html_bodies_skips_articles_and_empty(): void
    {
        $service = app(TopSectionsService::class);
        $json = json_encode([
            ['id' => 'html-1', 'type' => 'html', 'bodyHtml' => '<p>本文</p>'],
            ['id' => 'html-empty', 'type' => 'html', 'bodyHtml' => ''],
            ['id' => 'news-1', 'type' => 'articles'],
        ], JSON_THROW_ON_ERROR);

        self::assertSame(['<p>本文</p>'], $service->htmlBodies($json));
        self::assertSame([], $service->htmlBodies('[]'));
        self::assertSame([], $service->htmlBodies(null));
    }

    /** 不正 JSON は公開読取では空、保存ではエラー */
    public function test_invalid_json_is_empty_on_read_and_errors_on_save(): void
    {
        $service = app(TopSectionsService::class);

        self::assertSame([], $service->parseLenient('{'));
        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => '{',
        ]);
        self::assertArrayHasKey(TopSectionsSettingKey::Sections->value, $errors);
    }

    /** 未知 type は保存できない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_unknown_type_is_rejected(): void
    {
        $service = app(TopSectionsService::class);
        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => json_encode([
                ['id' => 'x', 'type' => 'stats'],
            ], JSON_THROW_ON_ERROR),
        ]);

        self::assertNotSame([], $errors);
        self::assertSame([], $service->parseLenient(
            json_encode([['id' => 'x', 'type' => 'stats']], JSON_THROW_ON_ERROR),
        ));
    }

    /** hero は保存 422、公開読取ではその行だけ捨てる
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_hero_is_rejected_on_save_and_skipped_on_read(): void
    {
        $service = app(TopSectionsService::class);
        $json = json_encode([
            [
                'id' => 'hero-1',
                'type' => 'hero',
                'badge' => '',
                'heading' => '見出し',
                'lead' => 'リード',
                'image' => '',
                'ctaPrimaryLabel' => '',
                'ctaPrimaryHref' => '',
                'ctaSecondaryLabel' => '',
                'ctaSecondaryHref' => '',
            ],
            ['id' => 'html-1', 'type' => 'html', 'bodyHtml' => '<p>残る</p>'],
        ], JSON_THROW_ON_ERROR);

        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => $json,
        ]);
        self::assertNotSame([], $errors);

        $sections = $service->parseLenient($json);
        self::assertCount(1, $sections);
        self::assertSame('html-1', $sections[0]->id);
        self::assertSame('<p>残る</p>', $sections[0]->bodyHtml);
    }

    /** HTML セクションに bodyHtml が無いと拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_html_section_requires_body_html_key(): void
    {
        $service = app(TopSectionsService::class);
        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => json_encode([
                ['id' => 'html-1', 'type' => 'html'],
            ], JSON_THROW_ON_ERROR),
        ]);

        self::assertNotSame([], $errors);
    }

    /** ID 重複は拒否する */
    public function test_duplicate_ids_are_rejected(): void
    {
        $service = app(TopSectionsService::class);
        $errors = $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => json_encode([
                ['id' => 'same', 'type' => 'articles'],
                ['id' => 'same', 'type' => 'articles'],
            ], JSON_THROW_ON_ERROR),
        ]);

        self::assertNotSame([], $errors);
    }

    /** デモ JSON は HTML + 記事一覧で合法
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_demo_html_and_articles_json_parses(): void
    {
        $this->enablePublicI18n(['public_locales' => 'ja,en']);

        $service = app(TopSectionsService::class);
        $json = $service->demoHtmlAndArticlesJson(
            ['ja' => '見出し', 'en' => 'Heading'],
            ['ja' => 'リード', 'en' => 'Lead'],
        );
        $sections = $service->parseLenient($json);

        self::assertCount(2, $sections);
        self::assertSame(TopSectionType::Html, $sections[0]->type);
        self::assertStringContainsString('見出し', $sections[0]->bodyHtml);
        self::assertStringContainsString('リード', $sections[0]->bodyHtml);
        self::assertStringContainsString('Heading', $json);
        self::assertStringContainsString('Lead', $json);
        $enSections = $service->parseLenient($json, 'en');
        self::assertStringContainsString('Heading', $enSections[0]->bodyHtml);
        self::assertSame(TopSectionType::Articles, $sections[1]->type);
        self::assertTrue($service->containsArticles($sections));
        self::assertSame([], $service->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => $json,
        ]));
    }

    /** キーが無いときは検証をスキップする */
    public function test_validate_skips_when_key_absent(): void
    {
        self::assertSame([], app(TopSectionsService::class)->validateAdminSettings([]));
    }
}
