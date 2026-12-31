<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Dto;

/**
 * テーマ HTML 取り込み実行結果
 */
final readonly class ThemeImportResult
{
    /**
     * @param boolean                $success          取り込み成功
     * @param integer                $exitCode         終了コード
     * @param string                 $output           標準出力・標準エラー（末尾）
     * @param list<string>           $violations       Lint / 変換違反
     * @param ThemeImportResultLists $lists            書き込みパス・フォールバック・警告
     * @param boolean                $reflectRequested 公開反映のバックグラウンド起動に成功したか
     * @param string                 $importedSlug     解決済みテーマ slug
     * @param string                 $topSectionsJson  SHOCOTTE_TOP_SECTIONS の JSON（無ければ空配列）
     */
    public function __construct(
        public bool $success,
        public int $exitCode,
        public string $output,
        public array $violations,
        public ThemeImportResultLists $lists = new ThemeImportResultLists,
        public bool $reflectRequested = false,
        public string $importedSlug = '',
        public string $topSectionsJson = '[]',
    ) {}
}
