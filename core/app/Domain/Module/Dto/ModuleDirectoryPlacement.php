<?php

declare(strict_types=1);

namespace App\Domain\Module\Dto;

/**
 * モジュールディレクトリ置換の結果
 *
 * 退避は導入が確定するまで残す
 */
readonly class ModuleDirectoryPlacement
{
    /**
     * @param string|null $backupDirectory 退避先。既存ディレクトリが無いときは null
     * @param string      $targetDirectory 置換先
     */
    public function __construct(
        public ?string $backupDirectory,
        public string $targetDirectory,
    ) {}
}
