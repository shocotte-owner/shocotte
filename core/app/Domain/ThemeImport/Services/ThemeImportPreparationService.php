<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Services\ThemeBuildValidationService;
use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Domain\ThemeImport\Dto\PreparedThemeImport;
use App\Domain\ThemeImport\Dto\ThemeImportResult;
use App\Domain\ThemeImport\Dto\ThemeImportResultLists;
use App\Domain\ThemeImport\Exceptions\ThemeImportNotConfigured;
use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Support\LocalDirectory;
use App\Support\ThemeImportSlug;
use App\Support\ThemeWebPath;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Throwable;

/**
 * 稼働用ソース・登録・公開成果物を変更せずに取込候補を生成・検証する
 */
final readonly class ThemeImportPreparationService
{
    /**
     * @param ThemeBuildWorkspaceService     $workspaces 作業コピー
     * @param ThemeImportCliRunService       $cliRun     部品 HTML の変換
     * @param ThemeRegistryRegenerateService $registry   作業コピー内の登録生成
     * @param ThemeBuildValidationService    $validation 共通ビルド・CSS 検証
     */
    public function __construct(
        private ThemeBuildWorkspaceService $workspaces,
        private ThemeImportCliRunService $cliRun,
        private ThemeRegistryRegenerateService $registry,
        private ThemeBuildValidationService $validation,
    ) {}

    /**
     * 検証成功候補だけを返す（ソース確定・Media 取込・TOP 保存・公開切替は行わない）
     *
     * @param string      $slug        新規テーマ slug
     * @param string      $inputDir    保存済み部品ディレクトリ
     * @param string|null $name        表示名
     * @param string|null $description 説明
     * @return PreparedThemeImport 取込候補
     *
     * @throws Throwable 前提条件・生成物が不正か、実行を継続できない場合
     */
    public function prepare(string $slug, string $inputDir, ?string $name = null, ?string $description = null): PreparedThemeImport
    {
        $slug = trim($slug);
        ThemeImportSlug::assertValid($slug);
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeImportNotConfigured(__('admin.errors.web_path_missing'));
        }

        foreach (['src/themes/', 'public/themes/'] as $directory) {
            $path = $webPath.'/'.$directory.$slug;
            if (file_exists($path) || is_link($path)) {
                throw new RuntimeException('An existing theme cannot be overwritten by an import candidate.');
            }
        }

        $workspace = $this->workspaces->create($webPath);
        try {
            $prepared = $this->generateAndValidate($workspace, $slug, $inputDir, $name, $description);
        } catch (ProcessTimedOutException $exception) {
            $process = $exception->getProcess();
            $prepared = new PreparedThemeImport(new ThemeImportResult(
                success: false,
                exitCode: 124,
                output: Str::substr($process->getOutput().$process->getErrorOutput()."\n".$exception->getMessage(), -8000),
                violations: [],
                importedSlug: $slug,
            ));
        } catch (Throwable $exception) {
            $this->workspaces->discard($webPath, $workspace);

            throw $exception;
        }

        if (! $prepared->result->success) {
            $this->workspaces->discard($webPath, $workspace);
        }

        return $prepared;
    }

    /**
     * 検証済みテーマだけを稼働用ソースへコピーする
     *
     * 公開中の .next と、既存テーマのディレクトリは変更しない。
     *
     * @param string              $webPath  稼働用 Web
     * @param PreparedThemeImport $prepared 検証成功の候補
     * @param string              $slug     新規 slug
     */
    public function install(string $webPath, PreparedThemeImport $prepared, string $slug): void
    {
        if (! $prepared->result->success || $prepared->workspacePath === null) {
            throw new RuntimeException('Only a verified theme import can be installed.');
        }

        ThemeImportSlug::assertValid($slug);
        $this->installDirectory($prepared->workspacePath, $webPath, 'src/themes/'.$slug, true);
        $this->installDirectory($prepared->workspacePath, $webPath, 'public/themes/'.$slug, false);
        if (! is_dir($webPath.'/src/themes/'.$slug)) {
            throw new RuntimeException('The verified theme did not include a theme directory.');
        }
    }

    /**
     * 検証済みコピーのディレクトリを稼働用の同じ相対パスへ置く
     *
     * @param string  $workspace 作業コピー
     * @param string  $webPath   稼働用 Web
     * @param string  $relative  相対パス
     * @param boolean $required  無いときに失敗するか
     */
    private function installDirectory(string $workspace, string $webPath, string $relative, bool $required): void
    {
        $source = $workspace.'/'.$relative;
        if (! file_exists($source)) {
            if ($required) {
                throw new RuntimeException('The verified theme did not include a theme directory.');
            }

            return;
        }

        $destination = $webPath.'/'.$relative;
        if (is_link($source) || is_link($destination) || file_exists($destination) || ! is_dir($source)) {
            throw new RuntimeException('The verified theme cannot be installed.');
        }

        LocalDirectory::copyExcept($source, $destination, []);
    }

    /**
     * 検証後に残った作業コピーを破棄する
     *
     * @param string              $webPath  稼働用 Web
     * @param PreparedThemeImport $prepared 取込候補
     */
    public function discard(string $webPath, PreparedThemeImport $prepared): void
    {
        if ($prepared->workspacePath === null || ! is_dir($prepared->workspacePath)) {
            return;
        }

        $this->workspaces->discard($webPath, $prepared->workspacePath);
    }

    /**
     * 作業コピーで生成・登録・共通検証を順に実行する
     *
     * @param string      $workspace   作業コピー
     * @param string      $slug        新規 slug
     * @param string      $inputDir    部品ディレクトリ
     * @param string|null $name        表示名
     * @param string|null $description 説明
     *
     * @throws Throwable 生成物が不足するかプロセス実行に失敗した場合
     */
    private function generateAndValidate(string $workspace, string $slug, string $inputDir, ?string $name, ?string $description): PreparedThemeImport
    {
        $cli = $this->cliRun->run($workspace, $slug, $inputDir, $name, $description);
        $validation = $cli['successful'] ? $this->validateGenerated($workspace, $slug) : null;
        $success = $validation->success ?? false;

        return new PreparedThemeImport(
            new ThemeImportResult(
                success: $success,
                exitCode: $validation->exitCode ?? $cli['exitCode'],
                output: Str::substr($cli['output']."\n".($validation->output ?? ''), -8000),
                violations: $cli['violations'],
                lists: new ThemeImportResultLists(writtenPaths: $cli['writtenPaths'], warnings: $cli['warnings']),
                importedSlug: $slug,
            ),
            $success ? $workspace : null,
            $cli['rawOutput'],
        );
    }

    /**
     * 必須生成物を確認し、登録再生成後に共通ビルド検証へ渡す
     *
     * @param string $workspace 作業コピー
     * @param string $slug      生成対象
     *
     * @throws RuntimeException CLI が必須ファイルを生成していない場合
     */
    private function validateGenerated(string $workspace, string $slug): PreparedThemeBuild
    {
        $theme = $workspace.'/src/themes/'.$slug;
        if (is_link($theme)) {
            throw new RuntimeException('An import candidate cannot be a directory link.');
        }

        foreach (['index.ts', 'theme.meta.ts', 'tokens.css', 'cms-html-source.ts'] as $file) {
            if (! is_file($theme.'/'.$file) || is_link($theme.'/'.$file)) {
                throw new RuntimeException('The import CLI did not produce the required theme files.');
            }
        }

        [$registryOk, $registryOutput] = $this->registry->run($workspace);
        if (! $registryOk) {
            return new PreparedThemeBuild(false, 1, $registryOutput, null);
        }

        $result = $this->validation->validate($workspace);

        return new PreparedThemeBuild($result->success, $result->exitCode, Str::substr($registryOutput."\n".$result->output, -8000), $result->workspacePath);
    }
}
