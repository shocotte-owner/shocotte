<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Page;
use App\Models\Setting;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;
use JsonException;
use Throwable;

/**
 * journal テーマ向けデモ（エディトリアル・カテゴリ別記事ハブ・横スクロールナビ）
 *
 * 訪問者向け文言は ja+en。会員機能・RBAC・EC は使わない。
 * 前提: DemoContentSeeder の about / contact / articles（親一覧）はそのまま利用する。
 * 再投入前に ThemeDemoSupport::purgeAllPackages() で他テーマ分を含めて削除する。
 * 再投入: make seed-demo-journal
 */
class JournalThemeDemoSeeder extends Seeder
{
    /**
     * シーダーの実行
     *
     * @throws JsonException JSON encode failed
     * @throws Throwable     メディア確保失敗・モジュール無効化失敗
     */
    public function run(): void
    {
        ThemeDemoSupport::purgeAllPackages();
        ThemeDemoSupport::clearModuleDemoData();
        ThemeDemoSupport::disableModulesIfEnabled('ec', 'rbac');

        $adminEmail = (string) config('shocotte.init_admin.email', 'admin@example.com');
        $author = User::where('email', $adminEmail)->first();
        $mediaUrls = JournalThemeDemoMedia::ensureStorageUrls($author?->id);

        $categories = $this->seedCategories();
        $tags = $this->seedTags();
        $this->seedArticles($author?->id, $categories, $tags, $mediaUrls);
        $this->seedArticleHubPages($categories);
        ArticlesParentPageSeed::ensure();
        $this->seedSettings($mediaUrls['top-masthead'] ?? '');
    }

    /**
     * @return array{essay: Category, interview: Category, review: Category}
     */
    private function seedCategories(): array
    {
        return [
            'essay' => Category::updateOrCreate(
                ['slug' => 'essay'],
                ['name' => ['ja' => 'エッセイ', 'en' => 'Essay']],
            ),
            'interview' => Category::updateOrCreate(
                ['slug' => 'interview'],
                ['name' => ['ja' => 'インタビュー', 'en' => 'Interview']],
            ),
            'review' => Category::updateOrCreate(
                ['slug' => 'review'],
                ['name' => ['ja' => 'レビュー', 'en' => 'Review']],
            ),
        ];
    }

    /**
     * @return array{photo: Tag, reading: Tag, design: Tag}
     */
    private function seedTags(): array
    {
        return [
            'photo' => Tag::updateOrCreate(
                ['slug' => 'photo'],
                ['name' => ['ja' => 'フォト', 'en' => 'Photo']],
            ),
            'reading' => Tag::updateOrCreate(
                ['slug' => 'reading'],
                ['name' => ['ja' => '読書', 'en' => 'Reading']],
            ),
            'design' => Tag::updateOrCreate(
                ['slug' => 'design'],
                ['name' => ['ja' => 'デザイン', 'en' => 'Design']],
            ),
        ];
    }

    /**
     * @param  integer|null                                                  $authorId
     * @param  array{essay: Category, interview: Category, review: Category} $categories
     * @param  array{photo: Tag, reading: Tag, design: Tag}                  $tags
     * @param  array<string, string>                                         $mediaUrls
     */
    private function seedArticles(
        ?int $authorId,
        array $categories,
        array $tags,
        array $mediaUrls,
    ): void {
        foreach (JournalThemeDemoArticles::definitions($mediaUrls) as $article) {
            $model = Article::updateOrCreate(
                ['slug' => $article['slug']],
                [
                    'title' => $article['title'],
                    'body' => $article['body'],
                    'excerpt' => $article['excerpt'],
                    'status' => ContentStatus::Published,
                    'visibility' => Visibility::Public,
                    'published_at' => now()->subDays($article['daysAgo']),
                    'author_id' => $authorId,
                ],
            );

            $categoryIds = array_map(
                static fn (string $key): int => $categories[$key]->id,
                $article['categoryKeys'],
            );
            $tagIds = array_map(
                static fn (string $key): int => $tags[$key]->id,
                $article['tagKeys'],
            );

            $model->categories()->sync($categoryIds);
            $model->tags()->sync($tagIds);
        }
    }

    /**
     * @param array{essay: Category, interview: Category, review: Category} $categories
     */
    private function seedArticleHubPages(array $categories): void
    {
        $hubs = [
            [
                'slug' => 'essay',
                'title' => ['ja' => 'エッセイ', 'en' => 'Essay'],
                'eyebrow' => ['ja' => 'エッセイ', 'en' => 'Essay'],
                'body' => [
                    'ja' => '<p>短い考察や日記的な読み物。journal の一覧リズムを確かめるカテゴリです。</p>',
                    'en' => '<p>Short essays and diary-style pieces that showcase the journal theme’s listing rhythm.</p>',
                ],
                'filter_category_id' => $categories['essay']->id,
            ],
            [
                'slug' => 'interview',
                'title' => ['ja' => 'インタビュー', 'en' => 'Interview'],
                'eyebrow' => ['ja' => 'インタビュー', 'en' => 'Interview'],
                'body' => [
                    'ja' => '<p>対談・取材記事。長めのリードと serif 見出しの組み合わせを想定しています。</p>',
                    'en' => '<p>Conversations and profiles—longer leads with serif headlines.</p>',
                ],
                'filter_category_id' => $categories['interview']->id,
            ],
            [
                'slug' => 'review',
                'title' => ['ja' => 'レビュー', 'en' => 'Review'],
                'eyebrow' => ['ja' => 'レビュー', 'en' => 'Review'],
                'body' => [
                    'ja' => '<p>書籍・文化のレビュー。抜粋文が効くカテゴリのデモです。</p>',
                    'en' => '<p>Book and culture reviews—where excerpts matter most.</p>',
                ],
                'filter_category_id' => $categories['review']->id,
            ],
        ];

        foreach ($hubs as $hub) {
            Page::updateOrCreate(
                ['slug' => $hub['slug']],
                [
                    'title' => $hub['title'],
                    'eyebrow' => $hub['eyebrow'],
                    'body' => $hub['body'],
                    'page_type' => 'articles',
                    'filter_category_id' => $hub['filter_category_id'],
                    'filter_tag_id' => null,
                    'status' => ContentStatus::Published,
                    'visibility' => Visibility::Public,
                    'published_at' => now(),
                ],
            );
        }
    }

    /**
     * journal 向けサイト設定・ナビ・フッタ
     *
     * @param  string $mastheadSrc TOP 表紙画像 URL
     *
     * @throws JsonException JSON encode failed
     */
    private function seedSettings(string $mastheadSrc): void
    {
        foreach ([
            ['key' => 'site_name', 'value' => 'Shocotte Journal', 'public_visible' => true],
            [
                'key' => 'site_description',
                'value' => json_encode([
                    'ja' => '読み物と余白を大切にする、エディトリアルなデモサイト。',
                    'en' => 'An editorial demo site built around thoughtful reading and generous whitespace.',
                ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'public_visible' => true,
            ],
            [
                'key' => 'top_sections',
                'value' => JournalThemeDemoTopSections::buildJson($mastheadSrc),
                'public_visible' => true,
            ],
            ['key' => 'member_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'member_registration_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'member_login_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'active_theme', 'value' => 'journal', 'public_visible' => true],
            ['key' => 'public_locales', 'value' => 'ja,en', 'public_visible' => false],
            ['key' => 'public_primary_locale', 'value' => 'ja', 'public_visible' => false],
            ['key' => 'public_fallback_locale', 'value' => 'ja', 'public_visible' => false],
            ['key' => 'nav_items', 'value' => $this->navJson(), 'public_visible' => true],
            [
                'key' => 'site_footer_link_columns',
                'value' => $this->footerLinksJson(),
                'public_visible' => true,
            ],
            [
                'key' => 'site_footer_description_html',
                'value' => json_encode(['ja' => '', 'en' => ''], JSON_THROW_ON_ERROR),
                'public_visible' => true,
            ],
            [
                'key' => 'site_footer_copyright_html',
                'value' => json_encode(
                    ['ja' => '© Shocotte Journal', 'en' => '© Shocotte Journal'],
                    JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE,
                ),
                'public_visible' => true,
            ],
            ['key' => 'public_i18n_enabled', 'value' => '1', 'public_visible' => false],
        ] as $row) {
            Setting::updateOrCreate(['key' => $row['key']], $row);
        }
    }

    /**
     * 公開ナビ JSON
     *
     * @throws JsonException JSON encode failed
     */
    private function navJson(): string
    {
        return json_encode([
            [
                'type' => 'link',
                'label' => ['ja' => 'ホーム', 'en' => 'Home'],
                'href' => '/',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'すべて', 'en' => 'All'],
                'href' => '/articles',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'エッセイ', 'en' => 'Essay'],
                'href' => '/essay',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'インタビュー', 'en' => 'Interview'],
                'href' => '/interview',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'レビュー', 'en' => 'Review'],
                'href' => '/review',
            ],
            [
                'type' => 'dropdown',
                'label' => ['ja' => 'サイト情報', 'en' => 'About'],
                'children' => [
                    [
                        'label' => ['ja' => 'このサイトについて', 'en' => 'About this site'],
                        'href' => '/about',
                    ],
                    [
                        'label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
                        'href' => '/contact',
                    ],
                ],
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * フッタリンク JSON（1 列・中央コロフォン用）
     *
     * @throws JsonException JSON encode failed
     */
    private function footerLinksJson(): string
    {
        return json_encode([
            [
                'title' => ['ja' => '', 'en' => ''],
                'links' => [
                    [
                        'label' => ['ja' => 'すべて', 'en' => 'All'],
                        'href' => '/articles',
                    ],
                    [
                        'label' => ['ja' => 'このサイトについて', 'en' => 'About'],
                        'href' => '/about',
                    ],
                    [
                        'label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
                        'href' => '/contact',
                    ],
                ],
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
