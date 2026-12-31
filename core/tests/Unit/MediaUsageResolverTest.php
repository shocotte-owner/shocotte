<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Media\Services\MediaUsageResolver;
use App\Enums\ContentStatus;
use App\Enums\TopSectionsSettingKey;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Media;
use App\Models\Page;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * メディア利用箇所解決
 */
final class MediaUsageResolverTest extends TestCase
{
    use RefreshDatabase;

    /** 本文に path が含まれる記事・固定ページを used_in に載せる */
    public function test_resolve_finds_article_and_page_body_references(): void
    {
        $path = 'media/e2e-ref.png';

        Article::factory()->create([
            'title' => '記事で使用',
            'slug' => 'uses-media',
            'body' => '<p><img src="/storage/'.$path.'" alt=""></p>',
        ]);
        Page::factory()->create([
            'title' => '固定で使用',
            'slug' => 'page-uses-media',
            'body' => '<p>'.$path.'</p>',
        ]);

        $resolved = $this->resolver()->resolve([$path, 'media/unused.png']);

        $this->assertCount(2, $resolved[$path]);
        $this->assertSame([], $resolved['media/unused.png']);
        $types = array_column($resolved[$path], 'type');
        $this->assertContains('article', $types);
        $this->assertContains('page', $types);
    }

    /** 空 paths は空配列 */
    public function test_resolve_empty_paths_returns_empty(): void
    {
        $this->assertSame([], $this->resolver()->resolve([]));
    }

    /** より長いファイル名への部分一致では誤検知しない */
    public function test_resolve_does_not_false_positive_on_path_prefix(): void
    {
        $shorter = 'media/e2e-prefix.png';
        $longer = 'media/e2e-prefix-wide.png';

        Article::factory()->create([
            'title' => '長いファイル名のみ',
            'slug' => 'long-only',
            'body' => '<p><img src="/storage/'.$longer.'" alt=""></p>',
        ]);

        $resolved = $this->resolver()->resolve([$shorter, $longer]);

        $this->assertSame([], $resolved[$shorter]);
        $this->assertCount(1, $resolved[$longer]);
    }

    /** hero_media_id の参照も used_in に載る */
    public function test_resolve_finds_page_hero_media_reference(): void
    {
        $path = 'media/e2e-hero-fk.png';
        $media = Media::factory()->create([
            'path' => $path,
            'mime_type' => 'image/png',
        ]);
        Page::factory()->create([
            'title' => 'ヒーロー参照',
            'slug' => 'hero-ref',
            'hero_media_id' => $media->id,
            'body' => ['ja' => '<p>本文のみ</p>'],
        ]);

        $resolved = $this->resolver()->resolve([$path]);

        $this->assertCount(1, $resolved[$path]);
        $this->assertSame('page', $resolved[$path][0]['type']);
    }

    /** URL エンコードされた storage パスも検出する */
    public function test_resolve_finds_url_encoded_storage_path(): void
    {
        $path = 'media/nested/e2e-encoded.png';

        Article::factory()->create([
            'title' => 'エンコード参照',
            'slug' => 'encoded-ref',
            'body' => '<p><img src="/storage/'.rawurlencode($path).'" alt=""></p>',
        ]);

        $resolved = $this->resolver()->resolve([$path]);

        $this->assertCount(1, $resolved[$path]);
        $this->assertSame('article', $resolved[$path][0]['type']);
    }

    /** 公開済み本文参照のみ publishedContentVisibilitiesForPath に含める */
    public function test_published_content_visibilities_for_path_ignores_drafts(): void
    {
        $path = 'media/published-ref.mp4';

        Article::factory()->create([
            'body' => '<video src="/storage/'.$path.'"></video>',
            'visibility' => Visibility::Public->value,
        ]);
        Article::factory()->create([
            'body' => '<video src="/storage/'.$path.'"></video>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Member->value,
        ]);

        $visibilities = $this->resolver()->publishedContentVisibilitiesForPath($path);

        $this->assertSame([Visibility::Public], $visibilities);
    }

    /** TOP html の参照は usedIn に載る */
    public function test_resolve_finds_top_html_body_references(): void
    {
        $path = 'media/e2e-top.png';
        $this->putTopHtml('<p><img src="/storage/'.$path.'" alt=""></p>');

        $resolved = $this->resolver()->resolve([$path, 'media/unused.png']);

        $this->assertCount(1, $resolved[$path]);
        $this->assertSame('setting', $resolved[$path][0]['type']);
        $this->assertSame('/admin/top', $resolved[$path][0]['url']);
        $this->assertSame([], $resolved['media/unused.png']);
    }

    /** 公開中の TOP html 参照は Public として配信対象になる */
    public function test_published_content_visibilities_includes_top_html_in_sections_mode(): void
    {
        $path = 'media/top-public.png';
        $this->putTopHtml('<img src="/storage/'.$path.'" alt="">');
        $this->putTopPageDisplay('sections');

        $visibilities = $this->resolver()->publishedContentVisibilitiesForPath($path);

        $this->assertSame([Visibility::Public], $visibilities);
    }

    /** TOP が固定ページ表示のとき、未表示の TOP html だけでは配信しない */
    public function test_published_content_visibilities_ignores_top_html_in_page_mode(): void
    {
        $path = 'media/top-hidden.png';
        $this->putTopHtml('<img src="/storage/'.$path.'" alt="">');
        $this->putTopPageDisplay('page');

        $this->assertSame(
            [],
            $this->resolver()->publishedContentVisibilitiesForPath($path),
        );
    }

    /** フッター HTML の参照はゲスト配信対象 */
    public function test_published_content_visibilities_includes_footer_html(): void
    {
        $path = 'media/footer-public.png';
        Setting::query()->updateOrCreate(
            ['key' => 'site_footer_description_html'],
            [
                'value' => '<p><img src="/storage/'.$path.'" alt=""></p>',
                'public_visible' => true,
            ],
        );

        $this->assertSame(
            [Visibility::Public],
            $this->resolver()->publishedContentVisibilitiesForPath($path),
        );
    }

    /** メール HTML の参照は受信者が未ログインでも配信対象（未参照は対象外） */
    public function test_published_content_visibilities_includes_mail_html(): void
    {
        $path = 'media/mail-public.png';
        Setting::query()->updateOrCreate(
            ['key' => 'member_verify_email_intro_html'],
            [
                'value' => '<p><img src="/storage/'.$path.'" alt=""></p>',
                'public_visible' => false,
            ],
        );

        $this->assertSame(
            [Visibility::Public],
            $this->resolver()->publishedContentVisibilitiesForPath($path),
        );
        $this->assertSame(
            [],
            $this->resolver()->publishedContentVisibilitiesForPath('media/not-in-mail.png'),
        );
    }

    /**
     * メディア利用箇所解決
     */
    private function resolver(): MediaUsageResolver
    {
        return $this->app->make(MediaUsageResolver::class);
    }

    /**
     * TOP html を settings に書く
     *
     * @param string $bodyHtml HTML セクション本文
     */
    private function putTopHtml(string $bodyHtml): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TopSectionsSettingKey::Sections->value],
            [
                'value' => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => $bodyHtml,
                    ],
                ], JSON_THROW_ON_ERROR),
                'public_visible' => true,
            ],
        );
    }

    /**
     * TOP 表示モードを書く
     *
     * @param string $display 表示モード（sections または page）
     */
    private function putTopPageDisplay(string $display): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TopSectionsSettingKey::Display->value],
            [
                'value' => $display,
                'public_visible' => true,
            ],
        );
    }
}
