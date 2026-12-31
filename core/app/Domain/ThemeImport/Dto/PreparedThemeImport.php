<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Dto;

/**
 * 取込候補の検証結果と作業コピー（稼働用への確定前）
 */
final readonly class PreparedThemeImport
{
    /**
     * @param ThemeImportResult $result        生成・ビルド・CSS の検証結果
     * @param string|null       $workspacePath 成功時だけ保持する作業コピー
     * @param string            $cliOutput     TOP 抽出を含む生成 CLI の元出力
     */
    public function __construct(
        public ThemeImportResult $result,
        public ?string $workspacePath = null,
        public string $cliOutput = '',
    ) {}
}
