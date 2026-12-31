<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Contracts\ModuleEnablement;

/**
 * テスト用のモジュール有効判定
 */
final readonly class FakeModuleEnablement implements ModuleEnablement
{
    /**
     * @param  list<string> $enabled 有効キー
     */
    public function __construct(
        private array $enabled,
    ) {}

    /**
     * 指定モジュールが有効か
     *
     * @param  string $module モジュールキー
     */
    public function enabled(string $module): bool
    {
        return in_array($module, $this->enabled, true);
    }
}
