<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Actions;

use App\Domain\Setting\Services\SettingReadService;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Domain\ThemeBuild\Services\ThemeReflectRequestService;
use App\Domain\ThemeImport\Dto\ThemeImportResult;
use App\Domain\ThemeImport\Exceptions\InvalidThemeTopLayoutArchive;
use App\Domain\ThemeImport\Services\ThemeImportFailureRollbackService;
use App\Domain\ThemeImport\Services\ThemeImportService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Support\ThemeWebPath;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

/**
 * 管理画面からのテーマ HTML 取り込みユースケース
 */
final readonly class RunThemeImportAction
{
    /**
     * @param ThemeImportService                $service          取り込みサービス
     * @param ThemeReflectRequestService        $reflectRequest   反映起動
     * @param SettingReadService                $settingRead      現行テーマ読取
     * @param ThemeTopLayoutArchiveService      $topLayoutArchive TOP アーカイブ
     * @param ThemeImportFailureRollbackService $failureRollback  失敗時ロールバック
     */
    public function __construct(
        private ThemeImportService $service,
        private ThemeReflectRequestService $reflectRequest,
        private SettingReadService $settingRead,
        private ThemeTopLayoutArchiveService $topLayoutArchive,
        private ThemeImportFailureRollbackService $failureRollback,
    ) {}

    /**
     * 部品 HTML をテーマパッケージへ取り込む
     *
     * @param  string|null             $slug          テーマ slug
     * @param  string|null             $name          表示名
     * @param  string|null             $description   説明
     * @param  list<UploadedFile>      $parts         部品 HTML とメタファイル
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @param  integer                 $actorId       取込実行者
     *
     * @throws ValidationException TOP sections JSON is unreadable or unknown type.
     */
    public function execute(
        ?string $slug,
        ?string $name,
        ?string $description,
        array $parts,
        array $declaredPaths = [],
        int $actorId = 0,
    ): ThemeImportResult {
        try {
            $result = $this->service->run(
                $slug,
                $name,
                $description,
                $parts,
                $declaredPaths,
                $actorId,
            );

            if (! $result->success) {
                return $result;
            }

            try {
                $this->persistTopLayoutArchives($result);
            } catch (InvalidThemeTopLayoutArchive $exception) {
                $this->rollbackImportedTheme($result->importedSlug);

                throw $exception;
            }
        } catch (InvalidThemeTopLayoutArchive $exception) {
            throw ValidationException::withMessages([
                'parts' => $exception->errors !== []
                    ? $exception->errors
                    : ['TOP sections are invalid.'],
            ]);
        }

        $reflectRequested = $this->tryRequestReflect();

        return new ThemeImportResult(
            success: $result->success,
            exitCode: $result->exitCode,
            output: $result->output,
            violations: $result->violations,
            lists: $result->lists,
            reflectRequested: $reflectRequested,
            importedSlug: $result->importedSlug,
            topSectionsJson: $result->topSectionsJson,
        );
    }

    /**
     * 成功時に現行ライブを退避し、抽出を新規 slug へ書く。ライブは変えない
     *
     * @param ThemeImportResult $result 取り込み結果
     *
     * @throws InvalidThemeTopLayoutArchive Sections JSON is invalid or unknown type.
     */
    private function persistTopLayoutArchives(ThemeImportResult $result): void
    {
        if ($result->importedSlug === '') {
            return;
        }

        $this->topLayoutArchive->archiveLive($this->activeThemeSlug());
        $this->topLayoutArchive->put($result->importedSlug, $result->topSectionsJson);
    }

    /**
     * いま有効なテーマ slug
     */
    private function activeThemeSlug(): string
    {
        $slug = trim((string) $this->settingRead->value('active_theme', 'default'));

        return $slug === '' ? 'default' : $slug;
    }

    /**
     * 取込 slug の成果物を取り消す
     *
     * @param string $importedSlug 取込 slug
     */
    private function rollbackImportedTheme(string $importedSlug): void
    {
        if ($importedSlug === '') {
            return;
        }

        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            return;
        }

        $this->failureRollback->rollback($webPath, $importedSlug, null);
    }

    /**
     * 取り込み後の公開反映を試みる
     */
    private function tryRequestReflect(): bool
    {
        try {
            $this->reflectRequest->request(ThemeReflectTrigger::Import);

            return true;
        } catch (ThemeReflectAlreadyRunning) {
            return false;
        }
    }
}
