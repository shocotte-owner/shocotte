<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\Setting\Services\UpdateAdminSettingsService;
use Illuminate\Support\Collection;

/**
 * 管理サイト設定の一括更新
 */
final readonly class UpdateAdminSettingsAction
{
    /**
     * @param UpdateAdminSettingsService $service 更新ユースケース
     */
    public function __construct(private UpdateAdminSettingsService $service) {}

    /**
     * @param  UpdateAdminSettingsInput $input 更新入力
     * @return Collection<int, AdminSettingData>
     */
    public function execute(UpdateAdminSettingsInput $input): Collection
    {
        return $this->service->update($input);
    }
}
