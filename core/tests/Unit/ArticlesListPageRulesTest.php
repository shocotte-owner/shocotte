<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Page\Enums\ArticlesParentPage;
use App\Domain\Page\Enums\PublicResolveReservedSlug;
use App\Domain\Page\Exceptions\ArticlesParentPageProtected;
use App\Domain\Page\Services\ArticlesListPageRules;
use App\Models\Page;
use App\Support\PublicLocale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Lang;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/** {@see ArticlesListPageRules} の判定 */
final class ArticlesListPageRulesTest extends TestCase
{
    use RefreshDatabase;

    private ArticlesListPageRules $rules;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->rules = $this->app->make(ArticlesListPageRules::class);
    }

    /** 親 slug 判定 */
    public function test_is_parent_slug(): void
    {
        self::assertTrue(ArticlesParentPage::isParentSlug('articles'));
        self::assertTrue(ArticlesParentPage::isParentSlug('Articles'));
        self::assertFalse(ArticlesParentPage::isParentSlug('news'));
    }

    /** 汎用 resolve ブロックに articles は含まない */
    public function test_blocks_resolve_excludes_articles(): void
    {
        self::assertFalse(PublicResolveReservedSlug::blocksResolve('articles'));
        self::assertTrue(PublicResolveReservedSlug::blocksResolve('admin'));
    }

    /** 公開第1セグメントと衝突する slug は resolve も割当も拒否する */
    public function test_infra_and_resolve_path_slugs_are_reserved(): void
    {
        foreach (['resolve', 'storage', 'sanctum', 'mcp', 'oauth', 'shop', 'ReSoLvE'] as $slug) {
            self::assertTrue(
                PublicResolveReservedSlug::blocksResolve($slug),
                $slug.' should block resolve',
            );
            self::assertContains(
                strtolower($slug),
                PublicResolveReservedSlug::forbiddenForAssignableSlug(),
            );
        }
    }

    /** 辞書 locale コードは割当禁止だが resolve はブロックしない */
    public function test_forbidden_assignable_includes_dictionary_locale_codes(): void
    {
        $forbidden = PublicResolveReservedSlug::forbiddenForAssignableSlug();

        self::assertContains('articles', $forbidden);
        self::assertContains('admin', $forbidden);
        foreach (PublicLocale::availableCodes() as $code) {
            self::assertContains($code, $forbidden);
            self::assertFalse(PublicResolveReservedSlug::blocksResolve($code));
        }
    }

    /** 言語コード slug の通常ページは ValidationException */
    public function test_assert_writable_rejects_locale_code_slug(): void
    {
        try {
            $this->rules->assertWritable(null, [
                'page_type' => 'normal',
                'slug' => 'en',
            ]);
            self::fail('ValidationException が投げられる想定');
        } catch (ValidationException $e) {
            self::assertArrayHasKey('slug', $e->errors());
        }
    }

    /** 言語コード注意の文言キーが ja / en に存在する */
    public function test_slug_locale_hint_keys_exist(): void
    {
        self::assertTrue(Lang::has('admin.ui.pages.slugLocaleHint', 'ja'));
        self::assertTrue(Lang::has('admin.ui.pages.slugLocaleHint', 'en'));
        self::assertNotSame(
            'admin.ui.pages.slugLocaleHint',
            __('admin.ui.pages.slugLocaleHint'),
        );
    }

    /** 親削除は例外 */
    public function test_assert_deletable_rejects_parent(): void
    {
        $page = Page::factory()->create([
            'slug' => 'articles',
            'page_type' => 'articles',
        ]);

        $this->expectException(ArticlesParentPageProtected::class);
        $this->rules->assertDeletable($page);
    }

    /** 親への filter は ValidationException */
    public function test_assert_writable_rejects_parent_filters(): void
    {
        try {
            $this->rules->assertWritable(null, [
                'page_type' => 'articles',
                'slug' => 'articles',
                'filter_category_id' => 1,
            ]);
            self::fail('ValidationException が投げられる想定');
        } catch (ValidationException $e) {
            self::assertArrayHasKey('filter_category_id', $e->errors());
        }
    }
}
