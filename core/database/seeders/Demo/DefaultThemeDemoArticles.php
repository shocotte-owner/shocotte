<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

/**
 * default テーマ向けデモ記事定義（ja+en）
 *
 * 公開一覧の pageSize（20）を超える件数にし、ページ送りの目視確認ができるようにする
 */
final class DefaultThemeDemoArticles
{
    /**
     * 一覧 2 ページ目用の埋め記事数（curated 4 + これで 21 件以上）
     */
    public const int PAGINATION_FILLER_COUNT = 18;

    /**
     * テーマ切替時に purge する slug（hello-shocotte は DemoContentSeeder 所有のため含めない）
     *
     * @return list<string>
     */
    public static function packageOwnedSlugs(): array
    {
        return [
            ...self::curatedOwnedSlugs(),
            ...self::paginationFillerSlugs(),
        ];
    }

    /**
     * @return list<string>
     */
    public static function paginationFillerSlugs(): array
    {
        $slugs = [];

        for ($n = 1; $n <= self::PAGINATION_FILLER_COUNT; $n++) {
            $slugs[] = sprintf('demo-pagination-%02d', $n);
        }

        return $slugs;
    }

    /**
     * @return list<array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }>
     */
    public static function definitions(): array
    {
        return [
            ...self::curatedDefinitions(),
            ...self::paginationFillerDefinitions(),
        ];
    }

    /**
     * @return list<string>
     */
    private static function curatedOwnedSlugs(): array
    {
        return [
            'site-overview',
            'release-notes',
            'customizing-theme',
        ];
    }

    /**
     * @return list<array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }>
     */
    private static function curatedDefinitions(): array
    {
        return [
            [
                'slug' => 'hello-shocotte',
                'title' => [
                    'ja' => 'Shocotte へようこそ',
                    'en' => 'Welcome to Shocotte',
                ],
                'excerpt' => [
                    'ja' => 'default テーマで公開サイトの基本動作を確認するための入門記事です。',
                    'en' => 'An introduction to the essentials of a public site using the default theme.',
                ],
                'body' => [
                    'ja' => '<p>Shocotte はヘッドレス CMS です。<strong>default</strong> テーマは素朴なレイアウトで、記事・固定ページ・フォームの動作確認に向いています。</p>',
                    'en' => '<p>Shocotte is a headless CMS. The <strong>default</strong> theme provides a clean layout for exploring articles, pages, and forms.</p>',
                ],
                'daysAgo' => 0,
                'categoryKeys' => ['guide'],
                'tagKeys' => ['beginner'],
            ],
            [
                'slug' => 'site-overview',
                'title' => [
                    'ja' => 'サイト構成の見方',
                    'en' => 'How the site is structured',
                ],
                'excerpt' => [
                    'ja' => 'トップ・記事一覧・固定ページ・フォームの関係を整理します。',
                    'en' => 'How the home page, article list, static pages, and forms relate.',
                ],
                'body' => [
                    'ja' => '<p>公開サイトはテーマがレイアウトを決め、Core がコンテンツを API 経由で渡します。</p>',
                    'en' => '<p>The theme controls the layout, while Core delivers content through the API.</p>',
                ],
                'daysAgo' => 3,
                'categoryKeys' => ['guide'],
                'tagKeys' => ['beginner'],
            ],
            [
                'slug' => 'release-notes',
                'title' => [
                    'ja' => 'リリースノート：デモデータの整理',
                    'en' => 'Release notes: demo data cleanup',
                ],
                'excerpt' => [
                    'ja' => 'テーマ別デモシーダとカテゴリ別記事ハブを追加しました。',
                    'en' => 'Theme demo seeders and category article hubs were added.',
                ],
                'body' => [
                    'ja' => '<p>お知らせカテゴリの記事ハブ <code>/news</code> で、このカテゴリだけを一覧できます。</p>',
                    'en' => '<p>The news hub at <code>/news</code> lists only that category.</p>',
                ],
                'daysAgo' => 7,
                'categoryKeys' => ['news'],
                'tagKeys' => ['update'],
            ],
            [
                'slug' => 'customizing-theme',
                'title' => [
                    'ja' => 'テーマを切り替えて比較する',
                    'en' => 'Switch themes to compare',
                ],
                'excerpt' => [
                    'ja' => '同じ記事でも default と journal では見え方が大きく変わります。',
                    'en' => 'See how the same article changes between the default and journal themes.',
                ],
                'body' => [
                    'ja' => '<p>管理画面のテーマ設定、または <code>make seed-demo-journal</code> で journal 向けデモに切り替えて比較してください。</p>',
                    'en' => '<p>Switch themes in the admin panel, or run <code>make seed-demo-journal</code>, to compare them.</p>',
                ],
                'daysAgo' => 10,
                'categoryKeys' => ['guide'],
                'tagKeys' => [],
            ],
        ];
    }

    /**
     * 公開一覧ページ送り確認用の埋め記事（一見してデモと分かる表記）
     *
     * @return list<array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }>
     */
    private static function paginationFillerDefinitions(): array
    {
        $rows = [];

        for ($n = 1; $n <= self::PAGINATION_FILLER_COUNT; $n++) {
            $label = sprintf('%02d', $n);
            $daysAgo = 10 + $n;
            $categoryKey = $n % 2 === 0 ? 'news' : 'guide';
            $tagKeys = $n % 3 === 0 ? ['update'] : ['beginner'];

            $rows[] = [
                'slug' => sprintf('demo-pagination-%02d', $n),
                'title' => [
                    'ja' => "デモ一覧用記事 {$label}",
                    'en' => "Demo list article {$label}",
                ],
                'excerpt' => [
                    'ja' => '公開記事一覧のページ送り確認用デモ記事です。',
                    'en' => 'A sample article for testing pagination on the public article list.',
                ],
                'body' => [
                    'ja' => "<p>これはページ送り確認用の<strong>デモ記事 {$label}</strong>です。本番コンテンツではありません。</p>",
                    'en' => "<p><strong>Demo list article {$label}</strong> is sample content for testing pagination. It is not production content.</p>",
                ],
                'daysAgo' => $daysAgo,
                'categoryKeys' => [$categoryKey],
                'tagKeys' => $tagKeys,
            ];
        }

        return $rows;
    }
}
