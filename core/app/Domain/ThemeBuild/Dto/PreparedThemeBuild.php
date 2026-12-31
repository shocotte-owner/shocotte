<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Dto;

/**
 * 稼働用成果物とは分離したビルド・検証結果
 */
final readonly class PreparedThemeBuild
{
    /**
     * @param boolean     $success       ビルドと CSS 検証の成功
     * @param integer     $exitCode      終了コード
     * @param string      $output        検証出力の末尾
     * @param string|null $workspacePath 成功時に保持する作業ディレクトリ（利用後は呼出側が破棄）
     */
    public function __construct(
        public bool $success,
        public int $exitCode,
        public string $output,
        public ?string $workspacePath,
    ) {}
}
