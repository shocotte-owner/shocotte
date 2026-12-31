<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理画面メディア一覧の filter / sort 契約 */
class AdminMediaListFilterTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->editor()->create());
    }

    /** メディア一覧は q で original_name を部分一致検索する */
    public function test_media_index_filters_by_q(): void
    {
        $match = Media::factory()->create(['original_name' => 'logo.png']);
        Media::factory()->create(['original_name' => 'other.pdf']);

        $response = $this->getJson('/api/admin/media?q=logo')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** メディア一覧は mime プレフィックスで絞込する */
    public function test_media_index_filters_by_mime(): void
    {
        $image = Media::factory()->create(['mime_type' => 'image/png']);
        Media::factory()->create(['mime_type' => 'video/mp4']);

        $response = $this->getJson('/api/admin/media?mime=image/')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$image->id], $ids);
    }

    /** メディア一覧は sort / dir で並び替える */
    public function test_media_index_sorts_by_size_asc(): void
    {
        $small = Media::factory()->create(['size' => 50]);
        $large = Media::factory()->create(['size' => 5000]);

        $response = $this->getJson('/api/admin/media?sort=size&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$small->id, $large->id], $ids);
    }

    /** メディア一覧は不正 sort をデフォルト順にフォールバックする */
    public function test_media_index_ignores_invalid_sort(): void
    {
        $older = Media::factory()->create(['created_at' => now()->subDay()]);
        $newer = Media::factory()->create(['created_at' => now()]);

        $response = $this->getJson('/api/admin/media?sort=bad')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $ids);
    }
}
