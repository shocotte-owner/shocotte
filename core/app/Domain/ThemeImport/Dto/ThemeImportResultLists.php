<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Dto;

/**
 * テーマ取り込み結果のうちパス・注意の一覧
 */
final readonly class ThemeImportResultLists
{
    /**
     * @param  list<string> $writtenPaths  生成されたファイルパス
     * @param  list<string> $fallbackPages 未提供部品により _shared へフォールバックする pages / memberPages キー
     * @param  list<string> $warnings      取込成功時の注意（サイトは落とさない）
     */
    public function __construct(
        public array $writtenPaths = [],
        public array $fallbackPages = [],
        public array $warnings = [],
    ) {}
}
