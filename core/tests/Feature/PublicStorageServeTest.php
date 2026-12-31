<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\ContentStatus;
use App\Enums\RoleSlug;
use App\Enums\TopSectionsSettingKey;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\Page;
use App\Models\Setting;
use App\Models\ThemeTopLayoutArchive;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** public disk の Range 対応・参照ベース配信 */
class PublicStorageServeTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Storage::fake('public');
    }

    /** 公開記事に参照されたメディアは配信できる */
    public function test_storage_route_serves_media_referenced_by_public_article(): void
    {
        $path = 'media/sample.mp4';
        Storage::disk('public')->put($path, 'fake-video-bytes');

        Article::factory()->create([
            'body' => '<p><img src="/storage/'.$path.'" alt=""></p>',
            'visibility' => Visibility::Public->value,
        ]);

        $this->get('/storage/'.$path)
            ->assertOk()
            ->assertHeader('Accept-Ranges', 'bytes');
    }

    /** Range リクエストに 206 で応答する */
    public function test_storage_route_supports_range_requests(): void
    {
        $path = 'media/range.mp4';
        Storage::disk('public')->put($path, '0123456789abcdef');

        Article::factory()->create([
            'body' => '<video src="/storage/'.$path.'"></video>',
            'visibility' => Visibility::Public->value,
        ]);

        $this->call(
            'GET',
            '/storage/'.$path,
            server: ['HTTP_RANGE' => 'bytes=0-4'],
        )
            ->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-4/16')
            ->assertHeader('Accept-Ranges', 'bytes');
    }

    /** 本文に挿入されていないメディアは配信しない */
    public function test_storage_route_hides_unreferenced_media(): void
    {
        Storage::disk('public')->put('media/orphan.mp4', 'orphan');

        $this->get('/storage/media/orphan.mp4')->assertNotFound();
    }

    /** 下書きのみで参照されているメディアは配信しない */
    public function test_storage_route_hides_media_only_in_draft_content(): void
    {
        $path = 'media/draft-only.mp4';
        Storage::disk('public')->put($path, 'draft');

        Article::factory()->create([
            'body' => '<img src="/storage/'.$path.'" alt="">',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ]);

        $this->get('/storage/'.$path)->assertNotFound();
    }

    /** 会員限定ページのメディアはゲストに配信しない */
    public function test_storage_route_hides_member_only_media_from_guest(): void
    {
        $path = 'media/member-only.mp4';
        Storage::disk('public')->put($path, 'secret');

        Article::factory()->create([
            'body' => '<video src="/storage/'.$path.'"></video>',
            'visibility' => Visibility::Member->value,
        ]);

        $this->get('/storage/'.$path)->assertNotFound();
    }

    /** 会員限定ページのメディアはログイン会員に配信する */
    public function test_storage_route_serves_member_only_media_to_member(): void
    {
        $path = 'media/member-ok.mp4';
        Storage::disk('public')->put($path, 'member');

        Article::factory()->create([
            'body' => '<video src="/storage/'.$path.'"></video>',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->get('/storage/'.$path)->assertOk();
    }

    /** 公開固定ページに参照されたメディアも配信できる */
    public function test_storage_route_serves_media_referenced_by_public_page(): void
    {
        $path = 'media/page-ref.png';
        Storage::disk('public')->put($path, 'png');

        Page::factory()->create([
            'body' => '<img src="/storage/'.$path.'" alt="">',
            'visibility' => Visibility::Public->value,
        ]);

        $this->get('/storage/'.$path)->assertOk();
    }

    /** TOP html に参照されたメディアはゲストにも配信する */
    public function test_storage_route_serves_media_referenced_by_top_html_to_guest(): void
    {
        $path = 'media/top-html.png';
        Storage::disk('public')->put($path, 'png');
        $this->putTopHtml('<p><img src="/storage/'.$path.'" alt=""></p>');

        $this->get('/storage/'.$path)->assertOk();
    }

    /** TOP が固定ページ表示のとき、未表示の TOP html 参照はゲストに出さない */
    public function test_storage_route_hides_top_html_media_when_top_is_page_mode(): void
    {
        $path = 'media/top-html-hidden.png';
        Storage::disk('public')->put($path, 'png');
        $this->putTopHtml('<img src="/storage/'.$path.'" alt="">');
        Setting::query()
            ->where('key', TopSectionsSettingKey::Display->value)
            ->update(['value' => 'page']);

        $this->get('/storage/'.$path)->assertNotFound();
    }

    /** フッター HTML に参照されたメディアはゲストにも配信する */
    public function test_storage_route_serves_media_referenced_by_footer_html_to_guest(): void
    {
        $path = 'media/footer-html.png';
        Storage::disk('public')->put($path, 'png');
        Setting::query()
            ->where('key', 'site_footer_description_html')
            ->update([
                'value' => '<p><img src="/storage/'.$path.'" alt=""></p>',
            ]);

        $this->get('/storage/'.$path)->assertOk();
    }

    /** メール HTML に参照されたメディアはゲストにも配信する（受信者は未ログイン） */
    public function test_storage_route_serves_media_referenced_by_mail_html_to_guest(): void
    {
        $path = 'media/mail-html.png';
        Storage::disk('public')->put($path, 'png');
        Setting::query()
            ->where('key', 'member_verify_email_intro_html')
            ->update([
                'value' => '<p><img src="/storage/'.$path.'" alt=""></p>',
            ]);

        $this->get('/storage/'.$path)->assertOk();
    }

    /** 過去の会員規約版だけの参照はゲストに出さず、会員には出す */
    public function test_storage_route_serves_legal_version_media_only_to_member(): void
    {
        $path = 'media/legal-version.png';
        Storage::disk('public')->put($path, 'png');
        MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now(),
            'privacy_html' => '<p><img src="/storage/'.$path.'" alt=""></p>',
            'terms_html' => '<p>terms</p>',
        ]);

        $this->get('/storage/'.$path)->assertNotFound();

        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->get('/storage/'.$path)->assertOk();
    }

    /** テーマ退避の TOP html だけの参照は配信しない */
    public function test_storage_route_hides_media_only_in_theme_top_layout_archive(): void
    {
        $path = 'media/archive-only.png';
        Storage::disk('public')->put($path, 'png');
        ThemeTopLayoutArchive::query()->create([
            'theme_slug' => 'e2e-archive',
            'payload' => [
                TopSectionsSettingKey::Sections->value => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => '<img src="/storage/'.$path.'" alt="">',
                    ],
                ], JSON_THROW_ON_ERROR),
                TopSectionsSettingKey::Display->value => 'sections',
                TopSectionsSettingKey::Slug->value => '',
            ],
        ]);

        $this->get('/storage/'.$path)->assertNotFound();
    }

    /** 管理ユーザーは本文未参照でもプレビュー用に配信できる */
    public function test_storage_route_allows_backend_user_without_reference(): void
    {
        Storage::disk('public')->put('media/admin-preview.mp4', 'preview');

        Sanctum::actingAs(User::factory()->admin()->create());

        $this->get('/storage/media/admin-preview.mp4')->assertOk();
    }

    /** media/ 以外の public disk パスは配信しない */
    public function test_storage_route_rejects_paths_outside_media_directory(): void
    {
        Storage::disk('public')->put('other/secret.txt', 'secret');

        $this->get('/storage/other/secret.txt')->assertNotFound();
    }

    /** パストラバーサルは拒否する */
    public function test_storage_route_rejects_path_traversal(): void
    {
        $this->get('/storage/../.env')->assertNotFound();
    }

    /**
     * TOP html を settings に書く
     *
     * @param string $bodyHtml HTML セクション本文
     *
     * @throws JsonException JSON encode failed.
     */
    private function putTopHtml(string $bodyHtml): void
    {
        Setting::query()
            ->where('key', TopSectionsSettingKey::Sections->value)
            ->update([
                'value' => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => $bodyHtml,
                    ],
                ], JSON_THROW_ON_ERROR),
            ]);
    }
}
