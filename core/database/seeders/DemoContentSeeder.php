<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domain\PublicSite\Services\TopSectionsService;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\Demo\ArticlesParentPageSeed;
use Database\Seeders\Demo\DemoContactFormSeed;
use Illuminate\Database\Seeder;
use JsonException;

/**
 * 動作確認用の最小コンテンツ・設定（テーマ非依存）
 *
 * 訪問者向け文言は ja+en。テーマ別のリッチなデモは Database\Seeders\Demo\*ThemeDemoSeeder を使う。
 * 例: make seed-demo-default / make seed-demo-journal
 */
class DemoContentSeeder extends Seeder
{
    /**
     * シーダーの実行
     *
     * @throws JsonException JSON encode failed.
     *
     * @SuppressWarnings("PHPMD.ExcessiveMethodLength")
     */
    public function run(): void
    {
        $adminEmail = (string) config('shocotte.init_admin.email', 'admin@example.com');
        $author = User::where('email', $adminEmail)->first();

        Article::updateOrCreate(
            ['slug' => 'hello-shocotte'],
            [
                'title' => [
                    'ja' => 'Shocotte へようこそ',
                    'en' => 'Welcome to Shocotte',
                ],
                'body' => [
                    'ja' => '<p>これは公開記事のサンプルです</p>',
                    'en' => '<p>This is a sample public article.</p>',
                ],
                'excerpt' => [
                    'ja' => '公開記事のサンプル',
                    'en' => 'A sample public article',
                ],
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now(),
                'author_id' => $author?->id,
            ],
        );

        Page::updateOrCreate(
            ['slug' => 'news'],
            [
                'title' => [
                    'ja' => 'ニュース',
                    'en' => 'News',
                ],
                'body' => [
                    'ja' => '<p>Shocotte の記事ハブです。</p>',
                    'en' => '<p>An article hub for Shocotte.</p>',
                ],
                'page_type' => 'articles',
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now(),
            ],
        );

        ArticlesParentPageSeed::ensure();

        Page::updateOrCreate(
            ['slug' => 'about'],
            [
                'title' => [
                    'ja' => 'このサイトについて',
                    'en' => 'About this site',
                ],
                'eyebrow' => [
                    'ja' => '概要',
                    'en' => 'About',
                ],
                'lead' => [
                    'ja' => 'Shocotte のサンプル固定ページです。',
                    'en' => 'A sample static page for Shocotte.',
                ],
                'cta_label' => [
                    'ja' => 'お問い合わせ',
                    'en' => 'Contact',
                ],
                'cta_href' => '/contact',
                'body' => [
                    'ja' => '<p>Shocotte のサンプル固定ページです。</p>',
                    'en' => '<p>A sample static page for Shocotte.</p>',
                ],
                'page_type' => 'normal',
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now(),
            ],
        );

        $this->seedContactFormPage();

        foreach ([
            ['key' => 'site_name', 'value' => 'Shocotte', 'public_visible' => true],
            [
                'key' => 'site_description',
                'value' => json_encode([
                    'ja' => '汎用 CMS',
                    'en' => 'A flexible, general-purpose CMS',
                ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'public_visible' => true,
            ],
            [
                'key' => 'top_sections',
                'value' => (app(TopSectionsService::class))->demoHtmlAndArticlesJson(
                    ['ja' => 'Shocotte', 'en' => 'Shocotte'],
                    ['ja' => '汎用 CMS', 'en' => 'A general-purpose CMS'],
                ),
                'public_visible' => true,
            ],
            ['key' => 'active_theme', 'value' => 'default', 'public_visible' => true],
        ] as $row) {
            Setting::updateOrCreate(['key' => $row['key']], $row);
        }
    }

    /**
     * お問い合わせフォーム固定ページを投入する
     */
    private function seedContactFormPage(): void
    {
        Page::updateOrCreate(
            ['slug' => 'contact'],
            [
                'title' => [
                    'ja' => 'お問い合わせ',
                    'en' => 'Contact',
                ],
                'eyebrow' => [
                    'ja' => 'お問い合わせ',
                    'en' => 'Contact',
                ],
                'body' => [
                    'ja' => '<p>以下のフォームよりお問い合わせください。</p>',
                    'en' => '<p>Please use the form below to contact us.</p>',
                ],
                'form_parts' => DemoContactFormSeed::formParts(),
                'success_message' => DemoContactFormSeed::successMessage(),
                ...DemoContactFormSeed::confirmationMailAttributes(),
                'page_type' => 'form',
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now(),
            ],
        );
    }
}
