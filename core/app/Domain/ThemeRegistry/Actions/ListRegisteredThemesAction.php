<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Actions;

use App\Domain\ThemeRegistry\Dto\RegisteredThemeEntry;
use App\Domain\ThemeRegistry\Services\ThemeRegistryService;

/**
 * 登録済みテーマ一覧取得ユースケース
 */
final readonly class ListRegisteredThemesAction
{
    /**
     * @param  ThemeRegistryService $service テーマ registry サービス
     */
    public function __construct(private ThemeRegistryService $service) {}

    /**
     * 登録済みテーマ一覧を返す
     *
     * @return list<RegisteredThemeEntry>
     */
    public function execute(): array
    {
        return $this->service->listRegistered();
    }
}
