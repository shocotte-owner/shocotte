<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Exceptions\InvalidThemeTopLayoutArchive;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Models\ThemeTopLayoutArchive;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use JsonException;
use Tests\TestCase;

/** テーマ TOP レイアウト退避・復元 */
final class ThemeTopLayoutArchiveServiceTest extends TestCase
{
    use RefreshDatabase;

    private ThemeTopLayoutArchiveService $service;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $this->service = new ThemeTopLayoutArchiveService(
            new SettingReadService,
            new SettingWriteService,
            app(TopSectionsService::class),
        );
    }

    /**
     * snapshot 指定の退避は、その後のライブ変更を混ぜない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_archive_from_snapshot_does_not_use_later_live(): void
    {
        $before = $this->htmlSectionsJson('snap-html', '<p>snapshot</p>');
        $later = $this->htmlSectionsJson('later-html', '<p>later</p>');
        $this->writeLive($before);
        $snapshot = (new SettingReadService)->snapshot();
        $this->writeLive($later);

        $this->service->archiveFromSnapshot('journal', $snapshot);

        $this->assertSame($later, $this->liveValue(TopSectionsSettingKey::Sections));
        $stored = $this->service->find('journal');
        $this->assertNotNull($stored);
        $this->assertSame($before, $stored->topSections);
        $this->assertStringNotContainsString('later', $stored->topSections);
    }

    /**
     * ライブ退避はアーカイブへ書き、ライブは変えない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_archive_live_does_not_change_live_settings(): void
    {
        $live = $this->htmlSectionsJson('archived-html', '<p>退避する本文</p>');
        $this->writeLive($live, TopPageMode::Page->value, 'about');

        $this->service->archiveLive('journal');

        $this->assertSame($live, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertSame(TopPageMode::Page->value, $this->liveValue(TopSectionsSettingKey::Display));
        $this->assertSame('about', $this->liveValue(TopSectionsSettingKey::Slug));

        $stored = $this->service->find('journal');
        $this->assertNotNull($stored);
        $this->assertSame($live, $stored->topSections);
        $this->assertSame(TopPageMode::Page->value, $stored->topPageDisplay);
        $this->assertSame('about', $stored->topPageSlug);
    }

    /**
     * 抽出の put はライブを変えない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_put_does_not_change_live_settings(): void
    {
        $live = $this->htmlSectionsJson('live-html', '<p>ライブのまま</p>');
        $extracted = $this->htmlSectionsJson('imported-html-1', '<section class="py-16">取込</section>');
        $this->writeLive($live);

        $this->service->put('corp', $extracted);

        $this->assertSame($live, $this->liveValue(TopSectionsSettingKey::Sections));
        $stored = $this->service->find('corp');
        $this->assertNotNull($stored);
        $this->assertSame($extracted, $stored->topSections);
        $this->assertSame(TopPageMode::Sections->value, $stored->topPageDisplay);
        $this->assertSame('', $stored->topPageSlug);
    }

    /**
     * 公開多言語 OFF でも public_locales 上の ja/en bodyHtml は put できる
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_put_accepts_declared_locale_body_html_when_i18n_off(): void
    {
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
        ]);
        $extracted = json_encode([
            [
                'id' => 'imported-html-1',
                'type' => 'html',
                'bodyHtml' => [
                    'ja' => '<section>日本語</section>',
                    'en' => '<section>English</section>',
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $this->service->put('corp', $extracted);

        $stored = $this->service->find('corp');
        $this->assertNotNull($stored);
        $this->assertSame($extracted, $stored->topSections);
    }

    /**
     * hero は書いてはいけない。行も残らない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_put_rejects_hero_and_writes_no_row(): void
    {
        $live = $this->htmlSectionsJson('live-html', '<p>残る</p>');
        $this->writeLive($live);
        $hero = json_encode([
            ['id' => 'hero-1', 'type' => 'hero', 'bodyHtml' => '<p>x</p>'],
        ], JSON_THROW_ON_ERROR);

        try {
            $this->service->put('journal', $hero);
            $this->fail('hero を受理してはならない');
        } catch (InvalidThemeTopLayoutArchive $exception) {
            $this->assertNotSame([], $exception->errors);
        }

        $this->assertSame($live, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertSame(0, ThemeTopLayoutArchive::query()->count());
    }

    /**
     * アーカイブ無しへ戻すと空 TOP。デモ HTML と前テーマの page 表示は残さない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_restore_missing_archive_clears_live_and_does_not_use_demo_html(): void
    {
        $previous = $this->htmlSectionsJson('prev-html', '<p>前テーマ</p>');
        $this->writeLive($previous, TopPageMode::Page->value, 'about');
        $demo = (app(TopSectionsService::class))->demoHtmlAndArticlesJson(
            ['ja' => 'Shocotte', 'en' => 'Shocotte'],
            ['ja' => '汎用 CMS', 'en' => 'A general-purpose CMS'],
        );

        $this->service->restoreLive('journal');

        $this->assertSame('[]', $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertSame(TopPageMode::Sections->value, $this->liveValue(TopSectionsSettingKey::Display));
        $this->assertSame('', $this->liveValue(TopSectionsSettingKey::Slug));
        $this->assertNotSame($demo, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertStringNotContainsString('前テーマ', (string) $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertStringNotContainsString('<h1>Shocotte</h1>', (string) $this->liveValue(TopSectionsSettingKey::Sections));
    }

    /**
     * 往復で本文・順・articles 有無と display / slug / SEO が戻る
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_restore_round_trips_sections_order_and_articles(): void
    {
        $json = json_encode([
            ['id' => 'imported-html-1', 'type' => 'html', 'bodyHtml' => '<section>1</section>'],
            ['id' => 'imported-articles-1', 'type' => 'articles'],
            ['id' => 'imported-html-2', 'type' => 'html', 'bodyHtml' => '<section>2</section>'],
        ], JSON_THROW_ON_ERROR);
        $this->writeLive(
            $json,
            TopPageMode::Sections->value,
            '',
            'archived title',
            'archived description',
        );
        $this->service->archiveLive('journal');
        $this->writeLive('[]', TopPageMode::Page->value, 'gone', '', '');

        $this->service->restoreLive('journal');

        $this->assertSame($json, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertSame(TopPageMode::Sections->value, $this->liveValue(TopSectionsSettingKey::Display));
        $this->assertSame('', $this->liveValue(TopSectionsSettingKey::Slug));
        $this->assertSame('archived title', $this->liveValue(TopSectionsSettingKey::MetaTitle));
        $this->assertSame('archived description', $this->liveValue(TopSectionsSettingKey::MetaDescription));
    }

    /**
     * 他 slug のアーカイブを混ぜない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_restore_does_not_mix_another_theme_archive(): void
    {
        $journal = $this->htmlSectionsJson('j-html', '<p>journal</p>');
        $corp = $this->htmlSectionsJson('c-html', '<p>corp</p>');
        $this->service->put('journal', $journal);
        $this->service->put('corp', $corp);
        $this->writeLive('[]');

        $this->service->restoreLive('journal');

        $this->assertSame($journal, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->assertStringNotContainsString('corp', (string) $this->liveValue(TopSectionsSettingKey::Sections));
    }

    /**
     * 削除はアーカイブだけ消し、ライブは触らない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_forget_deletes_archive_and_leaves_live(): void
    {
        $live = $this->htmlSectionsJson('live-html', '<p>残す</p>');
        $extracted = $this->htmlSectionsJson('imported-html-1', '<p>消す</p>');
        $this->writeLive($live);
        $this->service->put('journal', $extracted);

        $this->service->forget('journal');

        $this->assertNull($this->service->find('journal'));
        $this->assertSame($live, $this->liveValue(TopSectionsSettingKey::Sections));
        $this->service->restoreLive('journal');
        $this->assertSame('[]', $this->liveValue(TopSectionsSettingKey::Sections));
    }

    /**
     * 同一 slug は上書きされ、件数は 1 のまま
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_put_overwrites_the_same_slug(): void
    {
        $this->service->put('journal', $this->htmlSectionsJson('a', '<p>旧</p>'));
        $this->service->put('journal', $this->htmlSectionsJson('b', '<p>新</p>'));

        $this->assertSame(1, ThemeTopLayoutArchive::query()->where('theme_slug', 'journal')->count());
        $stored = $this->service->find('journal');
        $this->assertNotNull($stored);
        $this->assertStringContainsString('新', $stored->topSections);
        $this->assertStringNotContainsString('旧', $stored->topSections);
    }

    /** 予約 slug は ThemeImportSlug と同じく拒否する */
    public function test_rejects_reserved_shared_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('reserved');

        $this->service->archiveLive('_shared');
    }

    /** 空 slug を拒否する */
    public function test_rejects_empty_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);

        $this->service->put('', '[]');
    }

    /**
     * html 1 件の JSON
     *
     * @param  string $id       セクション ID
     * @param  string $bodyHtml 本文
     *
     * @throws JsonException JSON encode failed.
     */
    private function htmlSectionsJson(string $id, string $bodyHtml): string
    {
        return json_encode([
            ['id' => $id, 'type' => 'html', 'bodyHtml' => $bodyHtml],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * ライブ TOP 5 キーを書く
     *
     * @param string $sectionsJson       TOP sections JSON
     * @param string $display            TOP page display
     * @param string $pageSlug           TOP page slug
     * @param string $topMetaTitle       TOP meta title
     * @param string $topMetaDescription TOP meta description
     */
    private function writeLive(
        string $sectionsJson,
        string $display = 'sections',
        string $pageSlug = '',
        string $topMetaTitle = '',
        string $topMetaDescription = '',
    ): void {
        (new SettingWriteService)->saveValues([
            TopSectionsSettingKey::Sections->value => $sectionsJson,
            TopSectionsSettingKey::Display->value => $display,
            TopSectionsSettingKey::Slug->value => $pageSlug,
            TopSectionsSettingKey::MetaTitle->value => $topMetaTitle,
            TopSectionsSettingKey::MetaDescription->value => $topMetaDescription,
        ]);
    }

    /**
     * ライブ設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveValue(TopSectionsSettingKey $key): ?string
    {
        $value = Setting::query()->where('key', $key->value)->value('value');

        return $value === null ? null : (string) $value;
    }
}
