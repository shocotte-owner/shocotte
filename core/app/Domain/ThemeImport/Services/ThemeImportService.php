<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeBuild\Services\ThemeBuildService;
use App\Domain\ThemeImport\Dto\ThemeImportResult;
use App\Domain\ThemeImport\Dto\ThemeImportResultLists;
use App\Domain\ThemeImport\Enums\ThemeImportCliPrefix;
use App\Domain\ThemeImport\Exceptions\InvalidThemeTopLayoutArchive;
use App\Domain\ThemeImport\Exceptions\ThemeImportNotConfigured;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Support\LocalDirectory;
use App\Support\ThemeImportFallbackPages;
use App\Support\ThemeImportInputFiles;
use App\Support\ThemeImportManifest;
use App\Support\ThemeWebPath;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 部品 HTML からテーマパッケージを生成する
 */
final class ThemeImportService
{
    private const int OUTPUT_LIMIT = 8000;

    /**
     * @param  ThemeImportUploadStorage               $uploadStorage       アップロード保存
     * @param  ThemeRegistryRegenerateService         $registryRegenerate  Theme registry 再生成
     * @param  ThemeImportViolationTranslator         $violationTranslator Violation 翻訳
     * @param  ThemeImportCmsMediaIngestService       $cmsMediaIngest      Media を CMS Media へ取り込む
     * @param  ThemeImportTopSectionsMediaUrlRewriter $topMediaUrlRewriter TOP JSON の Media URL 化
     * @param  ThemeImportFailureRollbackService      $failureRollback     失敗時ロールバック
     * @param  ThemeImportCliRunService               $cliRun              Import CLI 実行
     * @param  ThemeImportPreparationService          $preparation         分離した生成と検証
     * @param  ThemeBuildService                      $builds              公開ビルドコマンドの判定
     */
    public function __construct(
        private readonly ThemeImportUploadStorage $uploadStorage,
        private readonly ThemeRegistryRegenerateService $registryRegenerate,
        private readonly ThemeImportViolationTranslator $violationTranslator,
        private readonly ThemeImportCmsMediaIngestService $cmsMediaIngest,
        private readonly ThemeImportTopSectionsMediaUrlRewriter $topMediaUrlRewriter,
        private readonly ThemeImportFailureRollbackService $failureRollback,
        private readonly ThemeImportCliRunService $cliRun,
        private readonly ThemeImportPreparationService $preparation,
        private readonly ThemeBuildService $builds,
    ) {}

    /**
     * 部品 HTML を一時ディレクトリへ保存し import CLI を実行する
     *
     * @param  string|null             $slug          テーマ slug（メタファイルと不一致時のみ使用）
     * @param  string|null             $name          表示名
     * @param  string|null             $description   説明
     * @param  list<UploadedFile>      $parts         部品 HTML とメタファイル
     * @param  array<int, string|null> $declaredPaths Declared relative paths from partsPaths
     * @param  integer                 $actorId       取込実行者（CMS Media 取込用）
     *
     * @throws ThemeImportNotConfigured Web path is not configured.
     * @throws ValidationException             Slug, files, or existing theme validation failed.
     * @throws InvalidThemeTopLayoutArchive    TOP sections JSON could not be read.
     */
    public function run(
        ?string $slug,
        ?string $name,
        ?string $description,
        array $parts,
        array $declaredPaths = [],
        int $actorId = 0,
    ): ThemeImportResult {
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeImportNotConfigured(
                __('admin.errors.web_path_missing'),
            );
        }

        $saved = $this->uploadStorage->saveUploadedParts($parts, $declaredPaths);
        $identity = $this->resolveImportIdentity(
            manifest: $saved['manifest'],
            slug: $slug,
            name: $name,
            description: $description,
        );
        $slug = $identity['slug'];
        $name = $identity['name'];
        $description = $identity['description'];

        $themeDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
        if (is_dir($themeDir)) {
            throw ValidationException::withMessages([
                'slug' => [__('admin.errors.theme_already_exists', ['slug' => $slug])],
            ]);
        }

        $savedFiles = $saved['htmlPaths'];
        $this->assertLayoutShellProvided($savedFiles);
        $fallbackPages = ThemeImportFallbackPages::resolveMissingPageKeys(
            array_map(static fn (string $path): string => basename($path), $savedFiles),
        );

        $inputDir = dirname($savedFiles[0]);
        $buildCommand = (string) config('shocotte.theme.build_command', 'npm run build');
        if ($this->builds->publishesNextArtifact($buildCommand)) {
            return $this->importVerifiedTheme(
                $webPath,
                $slug,
                $name,
                $description,
                $inputDir,
                $saved['manifest']->media,
                $actorId,
                $fallbackPages,
            );
        }

        $cli = $this->cliRun->run($webPath, $slug, $inputDir, $name, $description);

        if (! $cli['successful']) {
            return $this->failedCliImportResult(
                webPath: $webPath,
                themeDir: $themeDir,
                slug: $slug,
                inputDir: $inputDir,
                exitCode: $cli['exitCode'],
                output: $cli['output'],
                violations: $cli['violations'],
                writtenPaths: $cli['writtenPaths'],
                warnings: $cli['warnings'],
            );
        }

        try {
            return $this->finalizeSuccessfulImport(
                webPath: $webPath,
                inputDir: $inputDir,
                mediaPaths: $saved['manifest']->media,
                slug: $slug,
                actorId: $actorId,
                rawOutput: $cli['rawOutput'],
                output: $cli['output'],
                lists: new ThemeImportResultLists(
                    writtenPaths: $cli['writtenPaths'],
                    fallbackPages: $fallbackPages,
                    warnings: $cli['warnings'],
                ),
            );
        } catch (InvalidThemeTopLayoutArchive $exception) {
            $this->failureRollback->rollback($webPath, $slug, $inputDir);

            throw $exception;
        }
    }

    /**
     * 本番ビルドの検証を通ったテーマだけを稼働用ソースへ確定する
     *
     * 失敗時は既存テーマと現在の TOP を残す。公開中の .next はここでは切り替えない。
     *
     * @param string       $webPath       Web ルート
     * @param string       $slug          テーマ slug
     * @param string|null  $name          表示名
     * @param string|null  $description   説明
     * @param string       $inputDir      部品一時ディレクトリ
     * @param list<string> $mediaPaths    Manifest の media 列挙
     * @param integer      $actorId       実行者
     * @param list<string> $fallbackPages 未提供部品のフォールバック
     *
     * @throws InvalidThemeTopLayoutArchive TOP sections JSON could not be read.
     */
    private function importVerifiedTheme(
        string $webPath,
        string $slug,
        ?string $name,
        ?string $description,
        string $inputDir,
        array $mediaPaths,
        int $actorId,
        array $fallbackPages,
    ): ThemeImportResult {
        $prepared = $this->preparation->prepare($slug, $inputDir, $name, $description);
        if (! $prepared->result->success || $prepared->workspacePath === null) {
            LocalDirectory::removeRecursively($inputDir);

            return $this->withFallbackPages($prepared->result, $fallbackPages);
        }

        try {
            $this->preparation->install($webPath, $prepared, $slug);

            return $this->finalizeSuccessfulImport(
                webPath: $webPath,
                inputDir: $inputDir,
                mediaPaths: $mediaPaths,
                slug: $slug,
                actorId: $actorId,
                rawOutput: $prepared->cliOutput,
                output: $prepared->result->output,
                lists: new ThemeImportResultLists(
                    writtenPaths: $prepared->result->lists->writtenPaths,
                    fallbackPages: $fallbackPages,
                    warnings: $prepared->result->lists->warnings,
                ),
            );
        } catch (InvalidThemeTopLayoutArchive $exception) {
            $this->failureRollback->rollback($webPath, $slug, $inputDir);

            throw $exception;
        } catch (Throwable $exception) {
            $this->failureRollback->rollback($webPath, $slug, $inputDir);

            return new ThemeImportResult(
                success: false,
                exitCode: 1,
                output: $exception->getMessage(),
                violations: [$exception->getMessage()],
                lists: new ThemeImportResultLists(fallbackPages: $fallbackPages),
                importedSlug: $slug,
            );
        } finally {
            $this->preparation->discard($webPath, $prepared);
        }
    }

    /**
     * 検証結果へ、未提供部品のフォールバック一覧を載せる
     *
     * @param ThemeImportResult $result        検証結果
     * @param list<string>      $fallbackPages 未提供部品のフォールバック
     */
    private function withFallbackPages(ThemeImportResult $result, array $fallbackPages): ThemeImportResult
    {
        return new ThemeImportResult(
            success: $result->success,
            exitCode: $result->exitCode,
            output: $result->output,
            violations: $result->violations,
            lists: new ThemeImportResultLists(
                writtenPaths: $result->lists->writtenPaths,
                fallbackPages: $fallbackPages,
                warnings: $result->lists->warnings,
            ),
            importedSlug: $result->importedSlug,
        );
    }

    /**
     * CLI 失敗結果を組み立て、部分成果物を取り消す
     *
     * @param  string       $webPath      Web ルート
     * @param  string       $themeDir     テーマ dir
     * @param  string       $slug         取込 slug
     * @param  string       $inputDir     部品一時 dir
     * @param  integer      $exitCode     CLI 終了コード
     * @param  string       $output       切り詰め済み出力
     * @param  list<string> $violations   違反メッセージ
     * @param  list<string> $writtenPaths 書き込みパス
     * @param  list<string> $warnings     警告
     */
    private function failedCliImportResult(
        string $webPath,
        string $themeDir,
        string $slug,
        string $inputDir,
        int $exitCode,
        string $output,
        array $violations,
        array $writtenPaths,
        array $warnings,
    ): ThemeImportResult {
        if (is_dir($themeDir)) {
            $this->failureRollback->rollback($webPath, $slug, $inputDir);
        } else {
            LocalDirectory::removeRecursively($inputDir);
        }

        return new ThemeImportResult(
            success: false,
            exitCode: $exitCode,
            output: $output,
            violations: $violations,
            lists: new ThemeImportResultLists(
                writtenPaths: $writtenPaths,
                warnings: $warnings,
            ),
            importedSlug: $slug,
        );
    }

    /**
     * CLI 成功後に registry・Media 取込・TOP URL 化して結果を返す
     *
     * @param  string                 $webPath    Web ルート
     * @param  string                 $inputDir   部品一時ディレクトリ
     * @param  list<string>           $mediaPaths Manifest の media 列挙
     * @param  string                 $slug       テーマ slug
     * @param  integer                $actorId    実行者
     * @param  string                 $rawOutput  CLI 生出力
     * @param  string                 $output     切り詰め済み出力
     * @param  ThemeImportResultLists $lists      書き込み・警告・フォールバック
     *
     * @throws InvalidThemeTopLayoutArchive TOP sections JSON could not be read.
     */
    private function finalizeSuccessfulImport(
        string $webPath,
        string $inputDir,
        array $mediaPaths,
        string $slug,
        int $actorId,
        string $rawOutput,
        string $output,
        ThemeImportResultLists $lists,
    ): ThemeImportResult {
        [$registryOk, $registryOutput] = $this->registryRegenerate->run($webPath);
        $output = $this->appendOutputSection($output, 'Theme registry', $registryOutput);
        if (! $registryOk) {
            $violations = $this->violationTranslator->translateList([
                ThemeImportCliPrefix::Violation->value.'{"code":"registry.generation_failed"}',
            ]);

            return $this->failedImportResult(
                webPath: $webPath,
                inputDir: $inputDir,
                slug: $slug,
                output: $output,
                violations: $violations,
                lists: $lists,
            );
        }

        $topSectionsJson = $this->parseTopSectionsJson($rawOutput);
        if ($mediaPaths !== [] && $actorId >= 1) {
            try {
                $urlByRelativePath = $this->cmsMediaIngest->ingestFromInputDir(
                    $inputDir,
                    $mediaPaths,
                    $actorId,
                );
            } catch (Throwable $exception) {
                return $this->failedImportResult(
                    webPath: $webPath,
                    inputDir: $inputDir,
                    slug: $slug,
                    output: $output,
                    violations: [$exception->getMessage()],
                    lists: $lists,
                );
            }

            $topSectionsJson = $this->topMediaUrlRewriter->rewrite(
                $topSectionsJson,
                $slug,
                $urlByRelativePath,
            );
        }

        return new ThemeImportResult(
            success: true,
            exitCode: 0,
            output: $output,
            violations: [],
            lists: $lists,
            importedSlug: $slug,
            topSectionsJson: $topSectionsJson,
        );
    }

    /**
     * CLI 成功後の失敗結果を組み立て、取込成果物を取り消す
     *
     * @param  string                 $webPath    Web ルート
     * @param  string                 $inputDir   部品一時 dir
     * @param  string                 $slug       取込 slug
     * @param  string                 $output     切り詰め済み出力
     * @param  list<string>           $violations 違反メッセージ
     * @param  ThemeImportResultLists $lists      書き込み・警告・フォールバック
     */
    private function failedImportResult(
        string $webPath,
        string $inputDir,
        string $slug,
        string $output,
        array $violations,
        ThemeImportResultLists $lists,
    ): ThemeImportResult {
        $this->failureRollback->rollback($webPath, $slug, $inputDir);

        return new ThemeImportResult(
            success: false,
            exitCode: 1,
            output: $output,
            violations: $violations,
            lists: $lists,
            importedSlug: $slug,
        );
    }

    /**
     * CLI 出力にセクション見出しを付けて連結する
     *
     * @param  string $base    既存出力
     * @param  string $title   セクション見出し
     * @param  string $section 追記する出力
     */
    private function appendOutputSection(
        string $base,
        string $title,
        string $section,
    ): string {
        if (trim($section) === '') {
            return $base;
        }

        $merged = rtrim($base)."\n\n--- {$title} ---\n".$section;

        return $this->tailOutput($merged);
    }

    /**
     * メタファイルとフォーム入力から取り込み識別子を解決する
     *
     * @param  ThemeImportManifest $manifest    パース済みメタファイル
     * @param  string|null         $slug        フォームの識別子
     * @param  string|null         $name        フォームの表示名
     * @param  string|null         $description フォームの説明
     * @return array{slug: string, name: string|null, description: string|null}
     *
     * @throws ValidationException Slug mismatch or invalid slug.
     */
    private function resolveImportIdentity(
        ThemeImportManifest $manifest,
        ?string $slug,
        ?string $name,
        ?string $description,
    ): array {
        $formSlug = $slug !== null ? trim($slug) : '';
        if ($formSlug !== '' && $formSlug !== $manifest->slug) {
            throw ValidationException::withMessages([
                'slug' => [
                    __('admin.errors.theme_form_slug_mismatch', [
                        'form' => $formSlug,
                        'file' => ThemeImportManifest::FILE_NAME,
                        'manifest' => $manifest->slug,
                    ]),
                ],
            ]);
        }

        $resolvedName = $name !== null && trim($name) !== ''
            ? trim($name)
            : $manifest->name;
        $resolvedDescription = $description !== null && trim($description) !== ''
            ? trim($description)
            : $manifest->description;

        return [
            'slug' => $manifest->slug,
            'name' => $resolvedName,
            'description' => $resolvedDescription,
        ];
    }

    /**
     * layout.shell.html が含まれることを検証する
     *
     * @param  list<string> $savedFiles 保存済みファイルパス
     *
     * @throws ValidationException Layout shell part is missing.
     */
    private function assertLayoutShellProvided(array $savedFiles): void
    {
        foreach ($savedFiles as $path) {
            if (basename($path) === ThemeImportInputFiles::requiredLayoutShellFileName()) {
                return;
            }
        }

        $tempDir = dirname($savedFiles[0]);
        LocalDirectory::removeRecursively($tempDir);

        throw ValidationException::withMessages([
            'parts' => [
                __('admin.errors.theme_required_part_missing', [
                    'file' => ThemeImportInputFiles::requiredLayoutShellFileName(),
                ]),
            ],
        ]);
    }

    /**
     * SHOCOTTE_TOP_SECTIONS の JSON を取る。行が無ければ空配列
     *
     * プレフィックスはあるが JSON が切れ／不正なら空に落とさない
     *
     * @param string $output CLI 出力
     *
     * @throws InvalidThemeTopLayoutArchive Prefix is present but JSON is not readable.
     */
    private function parseTopSectionsJson(string $output): string
    {
        $json = ThemeImportCliPrefix::TopSections->firstPayloadJson($output);
        if ($json !== null) {
            return $json;
        }

        if (! str_contains($output, ThemeImportCliPrefix::TopSections->value)) {
            return '[]';
        }

        throw new InvalidThemeTopLayoutArchive([
            (string) __('admin.settings_validation.top_sections_invalid_json'),
        ]);
    }

    /**
     * ログ末尾を API 応答用に切り詰める
     *
     * @param  string $output コマンド出力
     */
    private function tailOutput(string $output): string
    {
        if (strlen($output) <= self::OUTPUT_LIMIT) {
            return $output;
        }

        return '...(truncated)...'.substr($output, -self::OUTPUT_LIMIT);
    }
}
