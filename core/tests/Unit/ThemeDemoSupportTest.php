<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Models\Article;
use App\Models\Category;
use App\Models\Module;
use App\Models\Page;
use App\Models\Setting;
use App\Support\ModuleRegistry;
use Database\Seeders\Demo\DefaultThemeDemoSeeder;
use Database\Seeders\Demo\JournalThemeDemoSeeder;
use Database\Seeders\Demo\ThemeDemoSupport;
use Database\Seeders\DemoContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\File;
use Tests\Support\InstallsThemeDemoModuleRow;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** テーマ別デモシーダの削除・再投入契約 */
class ThemeDemoSupportTest extends TestCase
{
    use InstallsThemeDemoModuleRow;
    use RefreshDatabase;

    /** テーマ切替時に他テーマの差分データを削除する */
    public function test_purge_all_packages_removes_theme_owned_content(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        self::assertDatabaseHas('articles', ['slug' => 'typography-for-reading']);
        self::assertDatabaseHas('pages', ['slug' => 'essay']);
        self::assertDatabaseHas('categories', ['slug' => 'essay']);

        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertDatabaseMissing('articles', ['slug' => 'typography-for-reading']);
        self::assertDatabaseMissing('pages', ['slug' => 'essay']);
        self::assertDatabaseMissing('categories', ['slug' => 'essay']);
        self::assertDatabaseHas('articles', ['slug' => 'site-overview']);
        self::assertDatabaseHas('pages', ['slug' => 'news']);
        self::assertDatabaseHas('articles', ['slug' => 'hello-shocotte']);
        self::assertDatabaseHas('pages', ['slug' => 'about']);
    }

    /** 同じテーマを再投入しても記事数が増えない */
    public function test_reseeding_same_theme_does_not_duplicate_articles(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(DefaultThemeDemoSeeder::class);

        $countAfterFirst = Article::query()->count();
        $ownedCount = count(ThemeDemoSupport::articleSlugs(ThemeDemoSupport::PACKAGE_DEFAULT)) + 1;

        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertSame($countAfterFirst, Article::query()->count());
        self::assertSame(
            $ownedCount,
            Article::query()->whereIn('slug', [
                'hello-shocotte',
                ...ThemeDemoSupport::articleSlugs(ThemeDemoSupport::PACKAGE_DEFAULT),
            ])->count(),
        );
    }

    /** default デモは公開一覧が 2 ページ以上になる件数（21 件以上）を入れる */
    public function test_default_demo_seeds_enough_articles_for_public_list_pagination(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertGreaterThanOrEqual(21, Article::query()->count());
        self::assertDatabaseHas('articles', ['slug' => 'demo-pagination-01']);
        self::assertDatabaseHas('articles', ['slug' => 'demo-pagination-18']);
    }

    /** purge はマニフェスト外の記事を残す */
    public function test_purge_leaves_non_demo_articles(): void
    {
        Article::factory()->create(['slug' => 'user-authored-post']);

        $this->seed(DemoContentSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        ThemeDemoSupport::purgeAllPackages();

        self::assertDatabaseHas('articles', ['slug' => 'user-authored-post']);
        self::assertDatabaseHas('articles', ['slug' => 'hello-shocotte']);
        self::assertDatabaseMissing('articles', ['slug' => 'typography-for-reading']);
    }

    /** デモ用ディレクトリが無いときは未登録のままにする */
    public function test_ensure_modules_enabled_skips_without_demo_zip_dir(): void
    {
        $previous = config('shocotte.modules.zip_dir');
        Config::set('shocotte.modules.zip_dir', '');

        try {
            ThemeDemoSupport::ensureModulesEnabled('not-shipped');
            self::assertNull(Module::query()->find('not-shipped'));
        } finally {
            Config::set('shocotte.modules.zip_dir', $previous);
        }
    }

    /** デモ用ディレクトリの署名済み zip を既存の install で入れて有効化する */
    public function test_ensure_modules_enabled_installs_signed_archive_from_demo_dir(): void
    {
        $key = 'zzseed';
        $zipPath = ModuleZipFactory::minimalZip($key);
        $dir = storage_path('app/demo-module-zips');
        File::ensureDirectoryExists($dir);
        File::copy($zipPath, $dir.'/'.$key.'.zip');
        File::delete($zipPath);
        $previous = config('shocotte.modules.zip_dir');
        Config::set('shocotte.modules.zip_dir', $dir);

        try {
            ThemeDemoSupport::ensureModulesEnabled($key);

            $row = Module::query()->find($key);
            self::assertTrue((bool) $row?->installed);
            self::assertTrue((bool) $row?->enabled);
        } finally {
            Config::set('shocotte.modules.zip_dir', $previous);
            File::deleteDirectory($dir);
            File::delete(storage_path('app/modules/'.$key.'.zip'));
            File::deleteDirectory(app_path('Modules/Zzseed'));
        }
    }

    /** purge は about / contact を残す */
    public function test_purge_leaves_base_pages(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        ThemeDemoSupport::purgeAllPackages();

        self::assertDatabaseHas('pages', ['slug' => 'about']);
        self::assertDatabaseHas('pages', ['slug' => 'contact']);
        self::assertDatabaseMissing('pages', ['slug' => 'essay']);
    }

    /** journal デモは会員機能を切り、有効な EC と RBAC を無効化する */
    public function test_journal_demo_turns_off_member_rbac_and_ec(): void
    {
        $this->installThemeDemoModuleRow('rbac', true);
        $this->installThemeDemoModuleRow('ec', true);
        $this->seed(DemoContentSeeder::class);

        $this->seed(JournalThemeDemoSeeder::class);

        self::assertSame(
            '0',
            Setting::query()->where('key', 'member_enabled')->value('value'),
        );
        self::assertSame(
            '0',
            Setting::query()->where('key', 'member_registration_enabled')->value('value'),
        );
        self::assertSame(
            '0',
            Setting::query()->where('key', 'member_login_enabled')->value('value'),
        );
        self::assertFalse((bool) Module::query()->find('ec')?->enabled);
        self::assertFalse((bool) Module::query()->find('rbac')?->enabled);
    }

    /** テーマデモは有効なモジュールが登録した削除処理を、記事などの投入前に実行する */
    public function test_theme_demo_runs_registered_module_reset_hooks(): void
    {
        $this->seed(DemoContentSeeder::class);
        $calls = 0;
        app(ModuleRegistry::class)->addThemeDemoResetHook(static function () use (&$calls): void {
            $calls++;
        });

        $this->seed(DefaultThemeDemoSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        self::assertSame(2, $calls);
    }

    /** 削除処理が登録されていなくてもテーマデモを投入できる */
    public function test_theme_demo_seeds_without_module_reset_hooks(): void
    {
        $this->seed(DemoContentSeeder::class);

        ThemeDemoSupport::clearModuleDemoData();
        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertDatabaseHas('articles', ['slug' => 'site-overview']);
    }

    /** journal 再投入後に default 固有の taxonomy が残らない */
    public function test_journal_reseed_removes_default_taxonomy(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertDatabaseHas('tags', ['slug' => 'beginner']);

        $this->seed(JournalThemeDemoSeeder::class);

        self::assertDatabaseMissing('tags', ['slug' => 'beginner']);
        self::assertDatabaseHas('tags', ['slug' => 'design']);
    }

    /** DemoContent のお問い合わせ form_parts / success_message は ja+en */
    public function test_demo_content_contact_form_parts_include_en(): void
    {
        $this->seed(DemoContentSeeder::class);

        $contact = Page::query()->where('slug', 'contact')->firstOrFail();
        self::assertSame('お名前', $contact->form_parts[0]['label']['ja'] ?? null);
        self::assertSame('Name', $contact->form_parts[0]['label']['en'] ?? null);
        self::assertSame('Search engine', $contact->form_parts[3]['options']['en'][0] ?? null);
        self::assertSame(
            'Thank you. We have received your message and will respond shortly.',
            $contact->success_message['en'] ?? null,
        );
        self::assertTrue((bool) $contact->form_send_confirmation_email);
        self::assertSame('email', $contact->form_confirmation_email_field_key);
    }

    /** default デモはナビ・taxonomy・記事・TOP に en を載せる */
    public function test_default_demo_includes_en_for_nav_taxonomy_and_articles(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(DefaultThemeDemoSeeder::class);

        $nav = (string) Setting::query()->where('key', 'nav_items')->value('value');
        self::assertStringContainsString('Articles', $nav);
        self::assertStringContainsString('Guide', $nav);
        self::assertStringContainsString('Contact', $nav);
        self::assertStringContainsString('/contact', $nav);

        $news = Category::query()->where('slug', 'news')->firstOrFail();
        self::assertSame('News', $news->name['en'] ?? '');

        $article = Article::query()->where('slug', 'hello-shocotte')->firstOrFail();
        self::assertSame('Welcome to Shocotte', $article->title['en'] ?? '');

        $top = (string) Setting::query()->where('key', 'top_sections')->value('value');
        self::assertStringContainsString('default-top-intro', $top);
        self::assertStringContainsString('comfortable reading width', $top);
        self::assertStringContainsString('シンプルなヘッダーと読みやすい本文幅', $top);

        self::assertSame(
            '1',
            Setting::query()->where('key', 'public_i18n_enabled')->value('value'),
        );
        self::assertSame(
            '0',
            Setting::query()->where('key', 'member_enabled')->value('value'),
        );

        $contact = Page::query()->where('slug', 'contact')->firstOrFail();
        self::assertSame('Name', $contact->form_parts[0]['label']['en'] ?? null);
    }

    /** journal デモはナビ・taxonomy・記事に en を載せる */
    public function test_journal_demo_includes_en_for_nav_taxonomy_and_articles(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        $nav = (string) Setting::query()->where('key', 'nav_items')->value('value');
        self::assertStringContainsString('Essay', $nav);
        self::assertStringContainsString('Interview', $nav);

        $essay = Category::query()->where('slug', 'essay')->firstOrFail();
        self::assertSame('Essay', $essay->name['en'] ?? '');

        $article = Article::query()->where('slug', 'typography-for-reading')->firstOrFail();
        self::assertSame('Typography basics for readability', $article->title['en'] ?? '');

        self::assertSame(
            '1',
            Setting::query()->where('key', 'public_i18n_enabled')->value('value'),
        );
    }
}
