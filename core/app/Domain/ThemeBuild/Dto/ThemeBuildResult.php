<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Dto;

use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;

/**
 * テーマビルド実行結果
 */
final readonly class ThemeBuildResult
{
    /**
     * @param boolean                     $success        ビルド成功
     * @param integer                     $exitCode       終了コード
     * @param string                      $output         標準出力・標準エラー（末尾）
     * @param boolean                     $restarted      Next 再起動を実行したか
     * @param string|null                 $restartMessage 再起動に関する補足
     * @param ThemeReflectFailedStep|null $failedStep     失敗段階（成功時は null）
     */
    public function __construct(
        public bool $success,
        public int $exitCode,
        public string $output,
        public bool $restarted,
        public ?string $restartMessage,
        public ?ThemeReflectFailedStep $failedStep = null,
    ) {}
}
