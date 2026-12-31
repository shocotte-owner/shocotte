<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Enums\TopSectionsSettingKey;
use App\Models\Article;
use App\Models\Media;
use App\Models\Setting;
use App\Models\User;
use App\Support\MediaUploadPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理メディア API の HTTP 契約・ActivityLog・認可 */
class AdminMediaApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    /** アップロード成功で media.created が記録される */
    public function test_media_store_writes_activity_log(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('photo.jpg', 20, 'image/jpeg'),
        ])->assertCreated();

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'media.created',
            'subject_id' => $response->json('id'),
        ]);
    }

    /** 削除は 204 で DB のみ消し media.deleted を残し、実ファイルは残す */
    public function test_media_destroy_deletes_record_keeps_file_and_logs(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $media = Media::factory()->create(['path' => 'media/orphan.jpg']);
        Storage::disk('public')->put($media->path, 'keep');

        $this->deleteJson('/api/admin/media/'.$media->id)->assertNoContent();

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'media.deleted',
            'subject_id' => $media->id,
        ]);
        Storage::disk('public')->assertExists('media/orphan.jpg');
    }

    /** 未許可 MIME（text/plain）は 422 */
    public function test_media_store_rejects_non_image(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** mp4 upload 成功 */
    public function test_media_store_accepts_mp4(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('clip.mp4', 100, 'video/mp4'),
        ])
            ->assertCreated()
            ->assertJsonPath('mimeType', 'video/mp4');
    }

    /** pdf upload 成功 */
    public function test_media_store_accepts_pdf(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('doc.pdf', 50, 'application/pdf'),
        ])
            ->assertCreated()
            ->assertJsonPath('mimeType', 'application/pdf');
    }

    /** 動画サイズ超過は 422 */
    public function test_media_store_rejects_oversized_video(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        Config::set('shocotte.media.limits', [
            'image/jpeg' => 10240,
            'image/png' => 10240,
            'image/gif' => 10240,
            'image/webp' => 10240,
            'video/mp4' => 100,
            'video/webm' => 512000,
            'application/pdf' => 20480,
        ]);

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('big.mp4', 101, 'video/mp4'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** upload-policy が config 値を返す */
    public function test_media_upload_policy_returns_configured_limits(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/media/upload-policy')
            ->assertOk()
            ->assertJsonPath('allowedMimes', MediaUploadPolicy::allowedMimes())
            ->assertJsonPath('maxKbByMime', MediaUploadPolicy::wirePayload()['maxKbByMime']);
    }

    /** config 上限変更が検証に反映される */
    public function test_media_store_respects_config_limit_override(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        Config::set('shocotte.media.limits', [
            'image/jpeg' => 5,
            'image/png' => 10240,
            'image/gif' => 10240,
            'image/webp' => 10240,
            'video/mp4' => 512000,
            'video/webm' => 512000,
            'application/pdf' => 20480,
        ]);

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('big.jpg', 6, 'image/jpeg'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** サイズ超過は 422 */
    public function test_media_store_rejects_oversized_file(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('huge.jpg', 10241, 'image/jpeg'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** 未認証は 401 */
    public function test_media_requires_auth(): void
    {
        $this->getJson('/api/admin/media')->assertUnauthorized();
        $this->postJson('/api/admin/media', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/media/1')->assertUnauthorized();
    }

    /** ability なし（カスタマー）は 403 */
    public function test_media_forbidden_without_ability(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Customer->value]));

        $this->getJson('/api/admin/media')->assertForbidden();
    }

    /** 複数 files で一括アップロードできる */
    public function test_media_store_accepts_multiple_files(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $response = $this->postJson('/api/admin/media', [
            'files' => [
                UploadedFile::fake()->createWithContent('a.jpg', 'bytes-a'),
                UploadedFile::fake()->createWithContent('b.png', 'bytes-b'),
            ],
        ])->assertCreated();

        $this->assertCount(2, $response->json('items'));
        $this->assertDatabaseCount('media', 2);
    }

    /** 空 files は 422（500 にしない） */
    public function test_media_store_empty_files_array_is_422(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', ['files' => []])
            ->assertUnprocessable();
    }

    /** file と files が両方空なら 422 */
    public function test_media_store_requires_file_or_files(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** 複数のうち非画像が混ざると 422 */
    public function test_media_store_rejects_non_image_in_files_array(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'files' => [
                UploadedFile::fake()->create('ok.jpg', 10, 'image/jpeg'),
                UploadedFile::fake()->create('bad.txt', 5, 'text/plain'),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['files.1']);
    }

    /** 一覧は本文参照のあるメディアに inUse / usedIn を付ける */
    public function test_media_index_includes_usage_when_referenced_in_article(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $used = Media::factory()->create([
            'path' => 'media/used-in-article.png',
            'original_name' => 'used-in-article.png',
        ]);
        $unused = Media::factory()->create([
            'path' => 'media/unused.png',
            'original_name' => 'unused.png',
        ]);

        Article::factory()->create([
            'title' => '参照記事',
            'slug' => 'refs-media',
            'body' => '<img src="/storage/'.$used->path.'">',
        ]);

        $response = $this->getJson('/api/admin/media')->assertOk();
        $byId = collect($response->json('data'))->keyBy('id');

        $this->assertTrue($byId[$used->id]['inUse']);
        $this->assertNotEmpty($byId[$used->id]['usedIn']);
        $this->assertFalse($byId[$unused->id]['inUse']);
        $this->assertSame([], $byId[$unused->id]['usedIn']);
    }

    /** 一覧は TOP html 参照のあるメディアにも inUse を付ける */
    public function test_media_index_includes_usage_when_referenced_in_top_html(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $used = Media::factory()->create([
            'path' => 'media/used-in-top.png',
            'original_name' => 'used-in-top.png',
        ]);

        Setting::query()->updateOrCreate(
            ['key' => TopSectionsSettingKey::Sections->value],
            [
                'value' => json_encode([
                    [
                        'id' => 'html-1',
                        'type' => 'html',
                        'bodyHtml' => '<img src="/storage/'.$used->path.'" alt="">',
                    ],
                ], JSON_THROW_ON_ERROR),
                'public_visible' => true,
            ],
        );

        $response = $this->getJson('/api/admin/media')->assertOk();
        $byId = collect($response->json('data'))->keyBy('id');

        $this->assertTrue($byId[$used->id]['inUse']);
        $this->assertSame('setting', $byId[$used->id]['usedIn'][0]['type']);
        $this->assertSame('/admin/top', $byId[$used->id]['usedIn'][0]['url']);
    }

    /** 同名ファイルは 409 と duplicateOf を返す */
    public function test_media_store_returns_409_on_duplicate_name(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $existing = Media::factory()->create([
            'original_name' => 'dup.jpg',
            'content_hash' => hash('sha256', 'seed-a'),
        ]);

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('dup.jpg', 10, 'image/jpeg'),
        ])
            ->assertStatus(409)
            ->assertJsonPath('duplicateOf.id', $existing->id)
            ->assertJsonPath('matchType', 'name');

        $this->assertDatabaseCount('media', 1);
    }

    /** 同一内容は hash で 409 */
    public function test_media_store_returns_409_on_duplicate_hash(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $bytes = 'same-image-bytes';
        $hash = hash('sha256', $bytes);
        $existing = Media::factory()->create([
            'original_name' => 'existing.jpg',
            'content_hash' => $hash,
        ]);

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->createWithContent(
                'different-name.jpg',
                $bytes,
            ),
        ])
            ->assertStatus(409)
            ->assertJsonPath('duplicateOf.id', $existing->id)
            ->assertJsonPath('matchType', 'hash');

        $this->assertDatabaseCount('media', 1);
    }

    /** overwrite なのに overwriteMediaId 欠落は FormRequest で 422 */
    public function test_media_store_overwrite_without_id_is_unprocessable(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('photo.jpg', 10, 'image/jpeg'),
            'duplicateAction' => 'overwrite',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['overwriteMediaId']);
    }

    /** duplicateAction=overwrite で既存 path を維持して更新する */
    public function test_media_store_overwrites_existing_media(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $existing = Media::factory()->create([
            'path' => 'media/keep-path.jpg',
            'original_name' => 'photo.jpg',
            'content_hash' => hash('sha256', 'old'),
        ]);
        Storage::disk('public')->put($existing->path, 'old');

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->createWithContent('photo.jpg', 'new-bytes'),
            'duplicateAction' => 'overwrite',
            'overwriteMediaId' => $existing->id,
        ])->assertCreated()
            ->assertJsonPath('id', $existing->id)
            ->assertJsonPath('path', 'media/keep-path.jpg');

        $this->assertDatabaseCount('media', 1);
        $this->assertSame('new-bytes', Storage::disk('public')->get($existing->path));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'media.updated',
            'subject_id' => $existing->id,
        ]);
    }

    /** duplicateAction=saveAsNew で別レコードとして保存する */
    public function test_media_store_save_as_new_creates_second_record(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        Media::factory()->create([
            'original_name' => 'dup.png',
            'content_hash' => hash('sha256', 'x'),
        ]);

        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('dup.png', 10, 'image/png'),
            'duplicateAction' => 'saveAsNew',
        ])
            ->assertCreated()
            ->assertJsonPath('originalName', 'dup (1).png');

        $this->assertDatabaseCount('media', 2);
        $this->assertDatabaseHas('media', ['original_name' => 'dup (1).png']);
    }

    /** 初回 upload は content_hash を保存する */
    public function test_media_store_persists_content_hash(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $bytes = 'hash-me';
        $response = $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->createWithContent('unique.jpg', $bytes),
        ])->assertCreated();

        $this->assertDatabaseHas('media', [
            'id' => $response->json('id'),
            'content_hash' => hash('sha256', $bytes),
        ]);
    }
}
