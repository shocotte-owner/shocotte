<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use Illuminate\Database\Seeder;

/**
 * 管理画面一覧の大量データ確認用 dummy — 投入（親シーダ）
 *
 * ターゲット指定:
 *   ADMIN_DUMMY_TARGET=articles php artisan db:seed --class=Database\\Seeders\\Dummy\\AdminDummySeeder
 *
 * make:
 *   make seed-admin-dummy
 *   make seed-admin-dummy DUMMY_TARGET=articles
 *   make seed-admin-dummy DUMMY_TARGET=list-paging
 */
final class AdminDummySeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        $target = AdminDummySupport::targetFromEnvironment();

        foreach (AdminDummySupport::seedClasses($target) as $class) {
            $this->call($class);
        }
    }
}
