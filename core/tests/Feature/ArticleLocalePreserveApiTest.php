<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開多言語 OFF 中の投稿保存で、既存の他言語を残す
 */
final class ArticleLocalePreserveApiTest extends TestCase
{
    use RefreshDatabase;

    /** OFF 中に主言語だけ送っても、保存済みの他言語は残る */
    public function test_update_while_multilingual_disabled_keeps_existing_locales(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create([
            'title' => ['ja' => '古いタイトル', 'en' => 'Old title'],
            'body' => ['ja' => '<p>日本語</p>', 'en' => '<p>English</p>'],
            'excerpt' => ['ja' => '古い抜粋', 'en' => 'Old excerpt'],
            'meta_title' => ['ja' => '古いメタ', 'en' => 'Old meta'],
            'meta_description' => ['ja' => '古い説明', 'en' => 'Old description'],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($article->updated_at);
        $this->assertNotNull($updatedAt);

        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
        ]);

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => '新しいタイトル',
            'slug' => $article->slug,
            'body' => '<p>更新した本文</p>',
            'excerpt' => '新しい抜粋',
            'metaTitle' => '新しいメタ',
            'metaDescription' => '新しい説明',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertOk();

        $fresh = $article->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(
            ['ja' => '新しいタイトル', 'en' => 'Old title'],
            $fresh->title,
        );
        $this->assertSame(
            ['ja' => '<p>更新した本文</p>', 'en' => '<p>English</p>'],
            $fresh->body,
        );
        $this->assertSame(
            ['ja' => '新しい抜粋', 'en' => 'Old excerpt'],
            $fresh->excerpt,
        );
        $this->assertSame(
            ['ja' => '新しいメタ', 'en' => 'Old meta'],
            $fresh->meta_title,
        );
        $this->assertSame(
            ['ja' => '新しい説明', 'en' => 'Old description'],
            $fresh->meta_description,
        );
    }

    /** OFF 中の空欄は主言語だけを空にし、保存済みの他言語は残す */
    public function test_update_while_multilingual_disabled_keeps_locales_when_cleared(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create([
            'title' => ['ja' => 'タイトル', 'en' => 'Title'],
            'body' => ['ja' => '<p>日本語</p>', 'en' => '<p>English</p>'],
            'excerpt' => ['ja' => '抜粋', 'en' => 'Excerpt'],
            'meta_title' => ['ja' => 'メタ', 'en' => 'Meta'],
            'meta_description' => ['ja' => '説明', 'en' => 'Description'],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($article->updated_at);
        $this->assertNotNull($updatedAt);

        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
        ]);

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => 'タイトル',
            'slug' => $article->slug,
            'body' => null,
            'excerpt' => null,
            'metaTitle' => null,
            'metaDescription' => null,
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertOk();

        $fresh = $article->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(['ja' => 'タイトル', 'en' => 'Title'], $fresh->title);
        $this->assertSame(['ja' => '', 'en' => '<p>English</p>'], $fresh->body);
        $this->assertSame(['ja' => '', 'en' => 'Excerpt'], $fresh->excerpt);
        $this->assertSame(['ja' => '', 'en' => 'Meta'], $fresh->meta_title);
        $this->assertSame(['ja' => '', 'en' => 'Description'], $fresh->meta_description);
    }

    /** ON 中は送った言語マップで置き換える */
    public function test_update_while_multilingual_enabled_replaces_with_sent_map(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create([
            'title' => ['ja' => '古いタイトル', 'en' => 'Old title'],
        ]);
        $updatedAt = ContentOptimisticLock::toWire($article->updated_at);
        $this->assertNotNull($updatedAt);

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => ['ja' => '日本語だけ'],
            'slug' => $article->slug,
            'body' => ['ja' => '<p>日本語</p>'],
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertOk();

        $fresh = $article->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame(['ja' => '日本語だけ'], $fresh->title);
    }
}
