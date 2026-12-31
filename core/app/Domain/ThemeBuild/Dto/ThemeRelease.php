<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Dto;

/**
 * Core と Web が共有する保持済みテーマ成果物の参照
 */
final readonly class ThemeRelease
{
    /**
     * @param string $relativePath Web ルートからのリリース相対パス
     * @param string $buildId      Next.js の BUILD_ID
     */
    public function __construct(
        public string $relativePath,
        public string $buildId,
    ) {}
}
