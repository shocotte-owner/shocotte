<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use RuntimeException;

/**
 * 作業用ソースまたは保持済みリリースの Next.js 成果物を確認する
 */
final class ThemeBuildArtifactService
{
    /**
     * シンボリックリンクではない成果物の BUILD_ID を返す
     *
     * @param string $projectPath Web ソースのルート
     *
     * @throws RuntimeException 成果物または BUILD_ID が不正な場合
     */
    public function buildId(string $projectPath): string
    {
        $next = $projectPath.'/.next';
        if (is_link($next) || ! is_file($next.'/BUILD_ID') || is_link($next.'/BUILD_ID')) {
            throw new RuntimeException('The theme build did not produce a Next.js build artifact.');
        }

        $buildId = trim((string) file_get_contents($next.'/BUILD_ID'));
        if (preg_match('/^[A-Za-z0-9_-]+$/D', $buildId) !== 1) {
            throw new RuntimeException('Invalid Next.js build identifier.');
        }

        return $buildId;
    }
}
