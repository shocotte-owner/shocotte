<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use App\Domain\Page\Enums\ArticlesParentPage;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;

/**
 * 親の記事一覧固定ページ（slug=articles）のデモ投入
 *
 * ThemeDemoSupport の purge 対象外。テーマ別デモは ensure の title / body / eyebrow で上書きする
 */
final class ArticlesParentPageSeed
{
    /**
     * 親一覧 Page を作成または更新する（サイト全体で 0 件または 1 件）
     *
     * @param  array<string, string>|string|null $title   見出し（未指定時は既定の記事一覧）
     * @param  array<string, string>|string|null $body    Intro 本文 HTML
     * @param  array<string, string>|string|null $eyebrow 見出し上ラベル
     */
    public static function ensure(
        array|string|null $title = null,
        array|string|null $body = null,
        array|string|null $eyebrow = null,
    ): void {
        Page::updateOrCreate(
            ['slug' => ArticlesParentPage::Slug],
            [
                'title' => $title ?? [
                    'ja' => '記事一覧',
                    'en' => 'Articles',
                ],
                'eyebrow' => $eyebrow ?? [
                    'ja' => '記事',
                    'en' => 'Stories',
                ],
                'body' => $body ?? [
                    'ja' => '<p>公開中の記事を新しい順に掲載しています。</p>',
                    'en' => '<p>Published articles are listed with the newest first.</p>',
                ],
                'page_type' => ArticlesParentPage::PageType,
                'filter_category_id' => null,
                'filter_tag_id' => null,
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now(),
            ],
        );
    }
}
