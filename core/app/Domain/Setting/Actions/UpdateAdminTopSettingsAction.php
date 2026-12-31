<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\UpdateAdminSettingsService;
use App\Enums\TopSectionsSettingKey;
use App\Support\ApiCase;
use Illuminate\Support\Collection;
use Throwable;

/**
 * 管理 TOP ページ設定の更新（TOP キー以外は拒否）
 */
final readonly class UpdateAdminTopSettingsAction
{
    /**
     * @param UpdateAdminSettingsService $updateAdminSettings 設定更新
     * @param SettingReadService         $settingRead         設定読取
     */
    public function __construct(
        private UpdateAdminSettingsService $updateAdminSettings,
        private SettingReadService $settingRead,
    ) {}

    /**
     * @param UpdateAdminSettingsInput $input 更新入力
     * @return Collection<int, AdminSettingData>
     *
     * @throws Throwable TOP 設定の更新に失敗した場合
     */
    public function execute(UpdateAdminSettingsInput $input): Collection
    {
        $this->assertOnlyTopKeys($input->settings);
        $this->updateAdminSettings->update($input);

        return $this->settingRead->listAdminTop();
    }

    /**
     * TOP 以外の Wire キーが含まれていれば拒否する
     *
     * @param  array<string, string|null> $settings Wire settings マップ
     */
    private function assertOnlyTopKeys(array $settings): void
    {
        $errors = [];

        foreach (
            ApiCase::unknownSettingWireKeys($settings, TopSectionsSettingKey::values()) as $wireKey
        ) {
            $errors[$wireKey] = [__('admin.settings_validation.unknown_key')];
        }

        if ($errors !== []) {
            throw new InvalidSettings($errors);
        }
    }
}
