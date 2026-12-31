<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Support\ModuleRegistry;
use Illuminate\Database\Seeder;

/**
 * ルートシーダ
 *
 * CMS 基本共通のロール・ユーザ・デモと登録済みモジュールシーダを流す
 */
class DatabaseSeeder extends Seeder
{
    /**
     * シーダーの実行
     *
     * @param  ModuleRegistry $modules モジュールレジストリ
     */
    public function run(ModuleRegistry $modules): void
    {
        $this->call([
            DefaultRolesSeeder::class,
            DefaultUsersSeeder::class,
            McpOAuthClientSeeder::class,
            DemoContentSeeder::class,
            DefaultMailSettingsSeeder::class,
            ModuleSeeder::class,
        ]);

        $this->call($modules->seeders());
    }
}
