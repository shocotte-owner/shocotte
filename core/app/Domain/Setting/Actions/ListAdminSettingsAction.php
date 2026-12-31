<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Services\SettingReadService;
use Illuminate\Support\Collection;

/**
 * 管理サイト設定一覧
 */
final readonly class ListAdminSettingsAction
{
    /**
     * @param SettingReadService $settingRead 設定読取
     */
    public function __construct(private SettingReadService $settingRead) {}

    /**
     * @return Collection<int, AdminSettingData>
     */
    public function execute(): Collection
    {
        return $this->settingRead->listAdmin();
    }
}
