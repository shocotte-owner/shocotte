<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use Illuminate\Filesystem\Filesystem;
use Throwable;

/**
 * モジュールディレクトリの退避付き置換
 *
 * 置換中の失敗はここで旧を戻す。成功後の退避は呼び出し側が確定まで保持する
 */
final class ModuleDirectoryReplacer
{
    /**
     * @param Filesystem $files ファイル操作
     */
    public function __construct(
        private Filesystem $files = new Filesystem,
    ) {}

    /**
     * 展開済みディレクトリを所定パスへ置く。既存があれば退避してから置換する
     *
     * 成功時は退避を削除しない。呼び出し側が discardBackup または restore する
     *
     * @param string $sourceDirectory 展開元（一時ディレクトリ内のモジュール根）
     * @param string $targetDirectory 置換先（例: app/Modules/{Name}）
     * @return string|null 退避先。既存が無いときは null
     *
     * @throws InvalidModuleArchive 退避・配置に失敗した場合（可能な限り旧を復元する）
     */
    public function replace(string $sourceDirectory, string $targetDirectory): ?string
    {
        if (! is_dir($sourceDirectory)) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.directoryMissingInArchive')],
            ]);
        }

        $backupDirectory = null;

        try {
            if (is_dir($targetDirectory)) {
                $backupDirectory = $this->allocateBackupDirectory($targetDirectory);
                $this->moveOrFail(
                    $targetDirectory,
                    $backupDirectory,
                    (string) __('admin.ui.modules.errors.unableToBackupDirectory'),
                );
            }

            $this->files->ensureDirectoryExists(dirname($targetDirectory));

            $this->moveOrFail(
                $sourceDirectory,
                $targetDirectory,
                (string) __('admin.ui.modules.errors.unableToPlaceDirectory'),
            );
        } catch (Throwable $exception) {
            $this->restoreBackup($backupDirectory, $targetDirectory);

            if ($exception instanceof InvalidModuleArchive) {
                throw $exception;
            }

            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.unableToReplaceDirectory')],
            ]);
        }

        return $backupDirectory;
    }

    /**
     * 導入確定後に退避を削除する
     *
     * @param string|null $backupDirectory 退避先。無いときは何もしない
     */
    public function discardBackup(?string $backupDirectory): void
    {
        if ($backupDirectory !== null && is_dir($backupDirectory)) {
            $this->files->deleteDirectory($backupDirectory);
        }
    }

    /**
     * 導入失敗時に旧ディレクトリを戻す。退避が無いときは置換先を削除する
     *
     * @param string|null $backupDirectory 退避先
     * @param string      $targetDirectory 置換先
     */
    public function restore(?string $backupDirectory, string $targetDirectory): void
    {
        if ($backupDirectory === null) {
            if (is_dir($targetDirectory)) {
                $this->files->deleteDirectory($targetDirectory);
            }

            return;
        }

        $this->restoreBackup($backupDirectory, $targetDirectory);
    }

    /**
     * @param string $targetDirectory 置換先
     */
    private function allocateBackupDirectory(string $targetDirectory): string
    {
        $base = storage_path('app/module-install-backup');
        $this->files->ensureDirectoryExists($base);

        return $base.DIRECTORY_SEPARATOR.basename($targetDirectory).'-'.uniqid('', true);
    }

    /**
     * @param string $from    移動元
     * @param string $to      移動先
     * @param string $message 失敗時メッセージ
     *
     * @throws InvalidModuleArchive 移動に失敗した場合
     */
    private function moveOrFail(string $from, string $to, string $message): void
    {
        if ($this->files->moveDirectory($from, $to)) {
            return;
        }

        // 移動元と移動先が別マウントだと rename は失敗する。そのときはコピーして元を消す
        if ($this->files->copyDirectory($from, $to) && $this->files->deleteDirectory($from)) {
            return;
        }

        throw new InvalidModuleArchive([
            'file' => [$message],
        ]);
    }

    /**
     * @param string|null $backupDirectory 退避先（無いときは何もしない）
     * @param string      $targetDirectory 復元先
     */
    private function restoreBackup(?string $backupDirectory, string $targetDirectory): void
    {
        if ($backupDirectory === null || ! is_dir($backupDirectory)) {
            return;
        }

        if (is_dir($targetDirectory)) {
            $this->files->deleteDirectory($targetDirectory);
        }

        $this->files->moveDirectory($backupDirectory, $targetDirectory);
    }
}
