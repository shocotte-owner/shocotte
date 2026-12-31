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
 * default テーマ向けデモ（シンプルなナビ・カテゴリ別記事ハブ。会員／EC なし）
 *
 * 訪問者向け文言は ja+en。親記事一覧（slug=articles）は ArticlesParentPageSeed で維持する。
 * 公開一覧のページ送り確認用に埋め記事を含め、公開記事は 21 件以上になる。
 * 会員・EC は covers* false に合わせ OFF／カタログ掃除。再投入: make seed-demo-default
 */
class DefaultThemeDemoSeeder extends Seeder
{
    /**
     * シーダーの実行
     *
     * @throws JsonException JSON encode failed.
     * @throws Throwable     モジュール無効化失敗
     */
    public function run(): void
    {
        ThemeDemoSupport::purgeAllPackages();
        ThemeDemoSupport::clearModuleDemoData();
        ThemeDemoSupport::disableEcIfEnabled();

        $adminEmail = (string) config('shocotte.init_admin.email', 'admin@example.com');
        $author = User::where('email', $adminEmail)->first();

        $categories = $this->seedCategories();
        $tags = $this->seedTags();
        $this->seedArticles($author?->id, $categories, $tags);
        $this->seedArticleHubPages($categories);
        ArticlesParentPageSeed::ensure();
        $this->seedSettings();
    }

    /**
     * @return array{news: Category, guide: Category}
     */
    private function seedCategories(): array
    {
        return [
            'news' => Category::updateOrCreate(
                ['slug' => 'news'],
                ['name' => ['ja' => 'お知らせ', 'en' => 'News']],
            ),
            'guide' => Category::updateOrCreate(
                ['slug' => 'guide'],
                ['name' => ['ja' => 'ガイド', 'en' => 'Guide']],
            ),
        ];
    }

    /**
     * @return array{beginner: Tag, update: Tag}
     */
    private function seedTags(): array
    {
        return [
            'beginner' => Tag::updateOrCreate(
                ['slug' => 'beginner'],
                ['name' => ['ja' => '入門', 'en' => 'Beginner']],
            ),
            'update' => Tag::updateOrCreate(
                ['slug' => 'update'],
                ['name' => ['ja' => 'アップデート', 'en' => 'Update']],
            ),
        ];
    }

    /**
     * @param  integer|null                           $authorId
     * @param  array{news: Category, guide: Category} $categories
     * @param  array{beginner: Tag, update: Tag}      $tags
     */
    private function seedArticles(?int $authorId, array $categories, array $tags): void
    {
        foreach (DefaultThemeDemoArticles::definitions() as $article) {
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
     * @param array{news: Category, guide: Category} $categories
     */
    private function seedArticleHubPages(array $categories): void
    {
        $hubs = [
            [
                'slug' => 'news',
                'title' => ['ja' => 'お知らせ', 'en' => 'News'],
                'eyebrow' => ['ja' => 'お知らせ', 'en' => 'News'],
                'body' => [
                    'ja' => '<p>更新情報やお知らせ記事の一覧です。</p>',
                    'en' => '<p>Updates and news articles.</p>',
                ],
                'filter_category_id' => $categories['news']->id,
            ],
            [
                'slug' => 'guide',
                'title' => ['ja' => 'ガイド', 'en' => 'Guide'],
                'eyebrow' => ['ja' => 'ガイド', 'en' => 'Guide'],
                'body' => [
                    'ja' => '<p>使い方や構成の説明記事をまとめています。</p>',
                    'en' => '<p>How-to guides and articles explaining the site structure.</p>',
                ],
                'filter_category_id' => $categories['guide']->id,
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
     * default 向けサイト設定・ナビ・フッター
     *
     * @throws JsonException JSON encode failed.
     */
    private function seedSettings(): void
    {
        foreach ([
            ['key' => 'site_name', 'value' => 'Shocotte Demo', 'public_visible' => true],
            [
                'key' => 'site_description',
                'value' => json_encode([
                    'ja' => 'シンプルなヘッダーと読みやすい本文幅で、記事・固定ページ・フォームの基本を確かめられます。',
                    'en' => 'Explore articles, pages, and forms in a clean layout designed for comfortable reading.',
                ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'public_visible' => true,
            ],
            [
                'key' => 'top_sections',
                'value' => DefaultThemeDemoTopSections::buildJson(),
                'public_visible' => true,
            ],
            ['key' => 'public_i18n_enabled', 'value' => '1', 'public_visible' => false],
            ['key' => 'public_locales', 'value' => 'ja,en', 'public_visible' => false],
            ['key' => 'public_primary_locale', 'value' => 'ja', 'public_visible' => false],
            ['key' => 'public_fallback_locale', 'value' => 'ja', 'public_visible' => false],
            ['key' => 'member_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'member_registration_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'member_login_enabled', 'value' => '0', 'public_visible' => true],
            ['key' => 'active_theme', 'value' => 'default', 'public_visible' => true],
            ['key' => 'nav_items', 'value' => $this->navJson(), 'public_visible' => true],
            [
                'key' => 'site_footer_link_columns',
                'value' => $this->footerLinkColumnsJson(),
                'public_visible' => true,
            ],
            [
                'key' => 'site_footer_description_html',
                'value' => json_encode([
                    'ja' => '<p>Shocotte の同梱 default テーマによるデモサイトです。</p>',
                    'en' => '<p>This demo site uses Shocotte&apos;s bundled default theme.</p>',
                ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'public_visible' => true,
            ],
            [
                'key' => 'site_footer_copyright_html',
                'value' => json_encode([
                    'ja' => '<p>© Shocotte Demo</p>',
                    'en' => '<p>© Shocotte Demo</p>',
                ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'public_visible' => true,
            ],
        ] as $row) {
            Setting::updateOrCreate(['key' => $row['key']], $row);
        }
    }

    /**
     * 公開ナビ JSON
     *
     * @throws JsonException JSON encode failed.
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
                'label' => ['ja' => '記事一覧', 'en' => 'Articles'],
                'href' => '/articles',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'お知らせ', 'en' => 'News'],
                'href' => '/news',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'ガイド', 'en' => 'Guide'],
                'href' => '/guide',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'このサイトについて', 'en' => 'About'],
                'href' => '/about',
            ],
            [
                'type' => 'link',
                'label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
                'href' => '/contact',
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * フッターリンク列 JSON
     *
     * @throws JsonException JSON encode failed.
     */
    private function footerLinkColumnsJson(): string
    {
        return json_encode([
            [
                'title' => ['ja' => 'コンテンツ', 'en' => 'Content'],
                'links' => [
                    [
                        'label' => ['ja' => '記事一覧', 'en' => 'Articles'],
                        'href' => '/articles',
                    ],
                    [
                        'label' => ['ja' => 'お知らせ', 'en' => 'News'],
                        'href' => '/news',
                    ],
                    [
                        'label' => ['ja' => 'ガイド', 'en' => 'Guide'],
                        'href' => '/guide',
                    ],
                ],
            ],
            [
                'title' => ['ja' => 'サイト', 'en' => 'Site'],
                'links' => [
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
