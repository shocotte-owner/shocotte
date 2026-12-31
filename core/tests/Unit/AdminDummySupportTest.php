<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ModuleRegistry;
use Database\Seeders\Dummy\AdminDummyArticlesPurgeSeeder;
use Database\Seeders\Dummy\AdminDummyArticlesSeeder;
use Database\Seeders\Dummy\AdminDummyCustomersSeeder;
use Database\Seeders\Dummy\AdminDummyPagesPurgeSeeder;
use Database\Seeders\Dummy\AdminDummyPagesSeeder;
use Database\Seeders\Dummy\AdminDummySupport;
use Tests\TestCase;

/** 管理画面ダミーデータのターゲット解決（本体＋モジュール登録） */
final class AdminDummySupportTest extends TestCase
{
    /** モジュールの登録が無いときは本体のターゲットだけを解決する */
    public function test_resolves_core_targets_only_without_module_registrations(): void
    {
        self::assertSame(
            ['all', ...AdminDummySupport::TARGETS, 'list-paging'],
            AdminDummySupport::validTargetNames(),
        );
        self::assertCount(count(AdminDummySupport::TARGETS), AdminDummySupport::seedClasses());
        self::assertSame([AdminDummyArticlesSeeder::class], AdminDummySupport::seedClasses('list-paging'));
        self::assertSame([AdminDummyArticlesPurgeSeeder::class], AdminDummySupport::purgeClasses('articles'));
    }

    /** 未登録のターゲット名は例外にする */
    public function test_rejects_unknown_target(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage('Invalid admin dummy target "ec-products"');

        AdminDummySupport::seedClasses('ec-products');
    }

    /** モジュールが登録したターゲットは個別・all・複合ターゲットに加わる */
    public function test_includes_module_registered_targets(): void
    {
        $registry = app(ModuleRegistry::class);
        $registry->addAdminDummyTarget(
            'module-items',
            AdminDummyPagesSeeder::class,
            AdminDummyPagesPurgeSeeder::class,
            ['list-paging'],
        );
        $registry->addAdminDummyTarget(
            'module-items',
            AdminDummyPagesSeeder::class,
            AdminDummyPagesPurgeSeeder::class,
            ['list-paging'],
        );

        self::assertContains('module-items', AdminDummySupport::validTargetNames());
        self::assertSame([AdminDummyPagesSeeder::class], AdminDummySupport::seedClasses('module-items'));
        self::assertSame([AdminDummyPagesPurgeSeeder::class], AdminDummySupport::purgeClasses('module-items'));
        self::assertSame(
            [AdminDummyArticlesSeeder::class, AdminDummyPagesSeeder::class],
            AdminDummySupport::seedClasses('list-paging'),
        );
        self::assertSame(['module-items'], $registry->adminDummyCompositeMembers('list-paging'));
    }

    /** モジュールは本体のターゲット名を上書きできない */
    public function test_module_cannot_override_core_target(): void
    {
        app(ModuleRegistry::class)->addAdminDummyTarget(
            'articles',
            AdminDummyCustomersSeeder::class,
            AdminDummyPagesPurgeSeeder::class,
        );

        self::assertSame([AdminDummyArticlesSeeder::class], AdminDummySupport::seedClasses('articles'));
        self::assertSame([AdminDummyArticlesPurgeSeeder::class], AdminDummySupport::purgeClasses('articles'));
    }

    /** テーマデモ投入前の削除処理は登録順に実行する */
    public function test_theme_demo_reset_hooks_run_in_registration_order(): void
    {
        $registry = app(ModuleRegistry::class);
        $calls = [];
        $registry->addThemeDemoResetHook(static function () use (&$calls): void {
            $calls[] = 'first';
        });
        $registry->addThemeDemoResetHook(static function () use (&$calls): void {
            $calls[] = 'second';
        });

        $registry->runThemeDemoResetHooks();

        self::assertSame(['first', 'second'], $calls);
    }
}
