<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Support\ThemeWebPath;
use Throwable;

/**
 * 作業用ソースでビルドと生成 CSS 検証を実行し、検証済み成果物を保持する
 */
final readonly class ThemeBuildPreparationService
{
    /**
     * @param ThemeBuildWorkspaceService  $workspaces 作業ディレクトリ
     * @param ThemeBuildValidationService $validation ビルド・CSS 検証
     */
    public function __construct(
        private ThemeBuildWorkspaceService $workspaces,
        private ThemeBuildValidationService $validation,
    ) {}

    /**
     * 稼働用成果物を変更せずにビルドと CSS 検証を完了する
     *
     * @return PreparedThemeBuild 検証結果（公開切替・再起動は行わない）
     *
     * @throws Throwable Web パスまたは作業コピーを準備できない場合
     */
    public function prepare(): PreparedThemeBuild
    {
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeBuildNotConfigured('ui.settings.themeBuild.webPathMissing');
        }

        $workspace = $this->workspaces->create($webPath);
        try {
            $result = $this->validation->validate($workspace);
        } catch (Throwable $exception) {
            $this->workspaces->discard($webPath, $workspace);

            throw $exception;
        }

        if (! $result->success) {
            $this->workspaces->discard($webPath, $workspace);
        }

        return $result;
    }
}
