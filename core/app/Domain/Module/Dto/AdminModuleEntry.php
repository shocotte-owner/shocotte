<?php

declare(strict_types=1);

namespace App\Domain\Module\Dto;

/**
 * 管理 API 向けモジュール 1 件
 */
final readonly class AdminModuleEntry
{
    /**
     * @param string      $key         モジュールキー
     * @param boolean     $bundled     基本 CMS 同梱
     * @param boolean     $installed   ディスク展開済み
     * @param boolean     $enabled     ランタイム ON
     * @param string|null $archivePath 保管 zip の storage 相対パス
     * @param string|null $version     Manifest 由来のバージョン
     */
    public function __construct(
        public string $key,
        public bool $bundled,
        public bool $installed,
        public bool $enabled,
        public ?string $archivePath,
        public ?string $version,
    ) {}
}
