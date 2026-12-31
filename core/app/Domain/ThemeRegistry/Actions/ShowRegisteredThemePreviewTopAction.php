<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Actions;

use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeNotFound;
use App\Domain\ThemeRegistry\Exceptions\ThemeRegistryNotConfigured;
use App\Domain\ThemeRegistry\Services\ThemeRegistryService;
use InvalidArgumentException;

/**
 * 登録済みテーマの TOP キャプチャ絶対パスを解決する
 */
final readonly class ShowRegisteredThemePreviewTopAction
{
    /**
     * @param  ThemeRegistryService $registry テーマ registry
     */
    public function __construct(
        private ThemeRegistryService $registry,
    ) {}

    /**
     * @param  string $slug テーマ識別子
     * @return string 画像ファイルの絶対パス
     *
     * @throws ThemeRegistryNotConfigured Web path is not configured.
     * @throws InvalidArgumentException    Slug is invalid.
     * @throws RegisteredThemeNotFound     Theme or preview file is missing.
     */
    public function execute(string $slug): string
    {
        $path = $this->registry->resolvePreviewTopAbsolutePath($slug);
        if ($path === null) {
            throw new RegisteredThemeNotFound(
                sprintf('Theme preview not found: %s', $slug),
            );
        }

        return $path;
    }
}
