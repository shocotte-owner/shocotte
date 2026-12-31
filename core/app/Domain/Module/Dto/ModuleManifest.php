<?php

declare(strict_types=1);

namespace App\Domain\Module\Dto;

/**
 * module.json の検証済み内容
 */
readonly class ModuleManifest
{
    /**
     * @param string       $key            モジュールキー
     * @param string       $version        Manifest バージョン
     * @param string|null  $minCoreVersion 要求 Core バージョン
     * @param list<string> $dependencies   依存モジュールキー
     */
    public function __construct(
        public string $key,
        public string $version,
        public ?string $minCoreVersion,
        public array $dependencies,
    ) {}
}
