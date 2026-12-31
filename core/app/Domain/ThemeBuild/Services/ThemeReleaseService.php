<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Dto\ThemeRelease;
use App\Support\ThemeWebPath;
use Illuminate\Support\Facades\File;
use JsonException;
use RuntimeException;

/**
 * 検証済み成果物を稼働用ディレクトリとは別に保持・参照する
 */
final readonly class ThemeReleaseService
{
    private const string DIRECTORY = '.shocotte-releases';

    private const string METADATA = '.shocotte-release.json';

    /**
     * @param ThemeBuildWorkspaceService $workspaces 作業パスの検証
     * @param ThemeBuildArtifactService  $artifacts  成果物の確認
     */
    public function __construct(
        private ThemeBuildWorkspaceService $workspaces,
        private ThemeBuildArtifactService $artifacts,
    ) {}

    /**
     * 成功候補をリリースとして保持し、既存の成果物と参照先は変更しない
     *
     * @param PreparedThemeBuild $prepared ビルドと CSS 検証の成功結果
     * @return ThemeRelease 保持した成果物の参照
     *
     * @throws RuntimeException 成功候補ではないか保持できない場合
     * @throws JsonException メタデータを生成できない場合
     */
    public function retain(PreparedThemeBuild $prepared): ThemeRelease
    {
        if (! $prepared->success || $prepared->workspacePath === null) {
            throw new RuntimeException('Only a verified theme build can be retained.');
        }

        $webPath = ThemeWebPath::canonicalDirectory(ThemeWebPath::resolve());
        $workspace = $prepared->workspacePath;
        $this->workspaces->assertOwnedPath($webPath, $workspace);
        $buildId = $this->artifacts->buildId($workspace);
        if (! is_link($workspace.'/node_modules') || readlink($workspace.'/node_modules') !== '../../node_modules') {
            throw new RuntimeException('Theme dependencies must use the shared relative path.');
        }

        $root = $this->releaseRoot($webPath);
        File::ensureDirectoryExists($root, 0700);
        $name = 'release-'.bin2hex(random_bytes(12));
        $metadata = json_encode(['version' => 1, 'buildId' => $buildId], JSON_THROW_ON_ERROR);
        $metadataPath = $workspace.'/'.self::METADATA;
        if (is_link($metadataPath)) {
            throw new RuntimeException('Theme release metadata cannot be a symbolic link.');
        }

        if (File::put($metadataPath, $metadata) === false || ! rename($workspace, $root.'/'.$name)) {
            throw new RuntimeException('Unable to retain the verified theme build.');
        }

        return new ThemeRelease(self::DIRECTORY.'/'.$name, $buildId);
    }

    /**
     * 保持済み成果物を相対パスで解決し、メタデータと BUILD_ID を照合する
     *
     * @param string $relativePath Web ルートからの相対パス
     * @return ThemeRelease 確認済みの参照
     *
     * @throws RuntimeException パス・成果物・メタデータが不正な場合
     */
    public function read(string $relativePath): ThemeRelease
    {
        if (preg_match('/^\.shocotte-releases\/release-[a-f0-9]{24}$/D', $relativePath) !== 1) {
            throw new RuntimeException('Invalid theme release path.');
        }

        $webPath = ThemeWebPath::canonicalDirectory(ThemeWebPath::resolve());
        $this->releaseRoot($webPath);
        $path = $webPath.'/'.$relativePath;
        $metadataPath = $path.'/'.self::METADATA;
        if (is_link($path) || ! is_file($metadataPath) || is_link($metadataPath)) {
            throw new RuntimeException('Theme release metadata is unavailable.');
        }

        try {
            $metadata = json_decode((string) file_get_contents($metadataPath), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new RuntimeException('Invalid theme release metadata.', previous: $exception);
        }

        $buildId = $this->artifacts->buildId($path);
        if (! is_array($metadata) || ($metadata['version'] ?? null) !== 1 || ($metadata['buildId'] ?? null) !== $buildId) {
            throw new RuntimeException('Theme release metadata does not match the build artifact.');
        }

        return new ThemeRelease($relativePath, $buildId);
    }

    /**
     * リリース用ディレクトリを解決する
     *
     * @param string $webPath Web の絶対パス
     *
     * @throws RuntimeException 保存先が外部へのリンクの場合
     */
    private function releaseRoot(string $webPath): string
    {
        $root = $webPath.'/'.self::DIRECTORY;
        if (is_link($root)) {
            throw new RuntimeException('The theme release directory cannot be a symbolic link.');
        }

        return $root;
    }
}
