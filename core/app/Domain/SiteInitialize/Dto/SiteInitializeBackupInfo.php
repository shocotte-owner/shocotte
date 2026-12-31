<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Dto;

/**
 * サイト初期化バックアップ 1 件
 */
final readonly class SiteInitializeBackupInfo
{
    /**
     * @param string  $filename     Zip ファイル名
     * @param string  $absolutePath サーバ上の絶対パス（大容量時の手動取得用）
     * @param integer $sizeBytes    バイトサイズ
     * @param string  $createdAt    ISO8601 日時
     */
    public function __construct(
        public string $filename,
        public string $absolutePath,
        public int $sizeBytes,
        public string $createdAt,
    ) {}
}
