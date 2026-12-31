<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Article;
use App\Models\Category;
use App\Models\Page;
use App\Models\Tag;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

/** 全言語の値を 1 列に保存する属性の列型と、言語ごとの上限の数え方 */
final class TranslatableColumnSchemaTest extends TestCase
{
    use RefreshDatabase;

    /** 長さの限られた文字列型 */
    private const array LENGTH_LIMITED_TYPES = ['varchar', 'char', 'string'];

    /** 言語別の値を持つすべての列が、長さの限られた文字列型ではない */
    public function test_translatable_columns_are_not_length_limited(): void
    {
        foreach ([Page::class, Article::class, Category::class, Tag::class] as $modelClass) {
            $table = (new $modelClass)->getTable();
            foreach ($modelClass::translatableAttributeNames() as $column) {
                self::assertNotContains(
                    strtolower(Schema::getColumnType($table, $column)),
                    self::LENGTH_LIMITED_TYPES,
                    "{$table}.{$column}",
                );
            }
        }
    }

    /** 6 言語の長い題名とメタ情報を保存して読み戻せる */
    public function test_saves_long_values_in_many_locales(): void
    {
        $locales = ['ja', 'en', 'de', 'fr', 'zh-hans', 'zh-hant'];
        $map = array_fill_keys($locales, str_repeat('あ', 255));

        $page = Page::factory()->create(['title' => $map, 'meta_title' => $map, 'meta_description' => $map]);
        $article = Article::factory()->create(['title' => $map, 'excerpt' => $map, 'meta_title' => $map]);

        self::assertSame($map, $page->fresh()?->meta_title);
        self::assertSame($map, $article->fresh()?->excerpt);
    }

    /** 言語ごとの上限は文字数で数える（日本語 255 文字は通り、256 文字は拒否する） */
    public function test_translatable_text_max_counts_characters(): void
    {
        $rule = new TranslatableText(app(TranslatableContentService::class), max: 255);

        self::assertTrue(Validator::make(['t' => ['ja' => str_repeat('あ', 255)]], ['t' => [$rule]])->passes());
        self::assertTrue(Validator::make(['t' => str_repeat('あ', 255)], ['t' => [$rule]])->passes());
        self::assertTrue(Validator::make(['t' => ['ja' => str_repeat('あ', 256)]], ['t' => [$rule]])->fails());
        self::assertTrue(Validator::make(['t' => str_repeat('a', 256)], ['t' => [$rule]])->fails());
    }
}
