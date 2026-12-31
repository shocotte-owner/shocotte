<?php

declare(strict_types=1);

namespace App\Support;

use App\Contracts\ModulePermissionCatalog;
use Illuminate\Database\Seeder;

/**
 * 有効モジュールが提供する横断リソースのレジストリ
 */
final class ModuleRegistry
{
    /**
     * モジュールシーダ
     *
     * @var array<class-string<Seeder>, class-string<Seeder>>
     */
    private array $seeders = [];

    /**
     * 無効化直前の処理（付け替えなど）
     *
     * @var list<callable(string): void>
     */
    private array $beforeDisableHooks = [];

    /**
     * モジュールキー → 権限カタログ
     *
     * @var array<string, ModulePermissionCatalog>
     */
    private array $permissionCatalogs = [];

    /**
     * 管理画面ダミーデータのターゲット名 → 投入・削除シーダ
     *
     * @var array<string, array{seed: class-string<Seeder>, purge: class-string<Seeder>}>
     */
    private array $adminDummyTargets = [];

    /**
     * 複合ターゲット名 → 含めるモジュールのターゲット名
     *
     * @var array<string, list<string>>
     */
    private array $adminDummyCompositeMembers = [];

    /**
     * テーマデモの投入前に、モジュールが持つデモ対象データを消す処理
     *
     * @var list<callable(): void>
     */
    private array $themeDemoResetHooks = [];

    /**
     * モジュールシーダを登録
     *
     * @param  class-string<Seeder> $seeder シーダクラス
     */
    public function addSeeder(string $seeder): void
    {
        $this->seeders[$seeder] = $seeder;
    }

    /**
     * 登録済みモジュールシーダを返す
     *
     * @return list<class-string<Seeder>>
     */
    public function seeders(): array
    {
        return array_values($this->seeders);
    }

    /**
     * モジュールの権限カタログを登録する
     *
     * @param  string                  $moduleKey モジュールキー（`Modules::enabled` と一致）
     * @param  ModulePermissionCatalog $catalog   固定権限定義
     */
    public function addPermissionCatalog(string $moduleKey, ModulePermissionCatalog $catalog): void
    {
        $this->permissionCatalogs[$moduleKey] = $catalog;
    }

    /**
     * 登録済みの権限カタログ（キー＝モジュールキー）
     *
     * @return array<string, ModulePermissionCatalog>
     */
    public function permissionCatalogs(): array
    {
        return $this->permissionCatalogs;
    }

    /**
     * 管理画面ダミーデータのターゲットを登録する
     *
     * @param string               $target     ターゲット名（make の DUMMY_TARGET に指定する名前）
     * @param class-string<Seeder> $seeder     投入シーダ
     * @param class-string<Seeder> $purger     削除シーダ
     * @param list<string>         $composites このターゲットを含める複合ターゲット名
     */
    public function addAdminDummyTarget(
        string $target,
        string $seeder,
        string $purger,
        array $composites = [],
    ): void {
        $this->adminDummyTargets[$target] = ['seed' => $seeder, 'purge' => $purger];

        foreach ($composites as $composite) {
            $members = $this->adminDummyCompositeMembers[$composite] ?? [];
            if (! in_array($target, $members, true)) {
                $members[] = $target;
            }
            $this->adminDummyCompositeMembers[$composite] = $members;
        }
    }

    /**
     * 登録済みの管理画面ダミーデータのターゲット（登録順）
     *
     * @return array<string, array{seed: class-string<Seeder>, purge: class-string<Seeder>}>
     */
    public function adminDummyTargets(): array
    {
        return $this->adminDummyTargets;
    }

    /**
     * 複合ターゲットに含めるモジュールのターゲット名
     *
     * @param  string $composite 複合ターゲット名
     * @return list<string>
     */
    public function adminDummyCompositeMembers(string $composite): array
    {
        return $this->adminDummyCompositeMembers[$composite] ?? [];
    }

    /**
     * テーマデモの投入前に実行する削除処理を登録する
     *
     * @param  callable(): void $hook モジュールが持つデモ対象データを消す処理
     */
    public function addThemeDemoResetHook(callable $hook): void
    {
        $this->themeDemoResetHooks[] = $hook;
    }

    /**
     * 登録済みのテーマデモ投入前の削除処理を実行する
     */
    public function runThemeDemoResetHooks(): void
    {
        foreach ($this->themeDemoResetHooks as $hook) {
            $hook();
        }
    }

    /**
     * 無効化直前フックを登録する
     *
     * @param  callable(string): void $hook キーを受け取り、必要なら付け替えや拒否
     */
    public function addBeforeDisableHook(callable $hook): void
    {
        $this->beforeDisableHooks[] = $hook;
    }

    /**
     * 登録フックを無効化直前に実行する
     *
     * @param  string $key モジュールキー
     */
    public function runBeforeDisable(string $key): void
    {
        foreach ($this->beforeDisableHooks as $hook) {
            $hook($key);
        }
    }
}
