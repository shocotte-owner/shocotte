<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Setting\Services\SettingWriteService;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開多言語 OFF 中のカテゴリ・タグ保存で、既存の他言語を残す
 */
final class TaxonomyLocalePreserveApiTest extends TestCase
{
    use RefreshDatabase;

    /** OFF 中に主言語だけ送っても、保存済みの他言語は残る */
    public function test_update_while_multilingual_disabled_keeps_existing_locales(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create([
            'name' => ['ja' => '古いカテゴリ', 'en' => 'Old category'],
            'slug' => 'old-category',
        ]);
        $tag = Tag::factory()->create([
            'name' => ['ja' => '古いタグ', 'en' => 'Old tag'],
            'slug' => 'old-tag',
        ]);

        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
        ]);

        $this->putJson('/api/admin/taxonomy/categories/'.$category->id, [
            'name' => '新しいカテゴリ',
            'slug' => $category->slug,
        ])->assertOk();
        $this->putJson('/api/admin/taxonomy/tags/'.$tag->id, [
            'name' => '新しいタグ',
            'slug' => $tag->slug,
        ])->assertOk();

        $freshCategory = $category->fresh();
        $freshTag = $tag->fresh();
        $this->assertNotNull($freshCategory);
        $this->assertNotNull($freshTag);
        $this->assertSame(
            ['ja' => '新しいカテゴリ', 'en' => 'Old category'],
            $freshCategory->name,
        );
        $this->assertSame(
            ['ja' => '新しいタグ', 'en' => 'Old tag'],
            $freshTag->name,
        );
    }

    /** ON 中は送った言語マップで置き換える */
    public function test_update_while_multilingual_enabled_replaces_with_sent_map(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create([
            'name' => ['ja' => '古いカテゴリ', 'en' => 'Old category'],
            'slug' => 'replace-category',
        ]);
        $tag = Tag::factory()->create([
            'name' => ['ja' => '古いタグ', 'en' => 'Old tag'],
            'slug' => 'replace-tag',
        ]);

        $this->putJson('/api/admin/taxonomy/categories/'.$category->id, [
            'name' => ['ja' => '日本語カテゴリ'],
            'slug' => $category->slug,
        ])->assertOk();
        $this->putJson('/api/admin/taxonomy/tags/'.$tag->id, [
            'name' => ['ja' => '日本語タグ'],
            'slug' => $tag->slug,
        ])->assertOk();

        $freshCategory = $category->fresh();
        $freshTag = $tag->fresh();
        $this->assertNotNull($freshCategory);
        $this->assertNotNull($freshTag);
        $this->assertSame(['ja' => '日本語カテゴリ'], $freshCategory->name);
        $this->assertSame(['ja' => '日本語タグ'], $freshTag->name);
    }
}
