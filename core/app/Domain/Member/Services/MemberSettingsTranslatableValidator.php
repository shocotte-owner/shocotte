<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Setting\Dto\SettingSnapshot;

/**
 * 会員設定 translatable（規約 HTML・メンテナンスメッセージ）の管理保存検証
 */
final readonly class MemberSettingsTranslatableValidator
{
    /**
     * @param MemberRegistrationLegalTranslatableService  $legal       規約 HTML
     * @param MemberMaintenanceMessageTranslatableService $maintenance メンテナンス文言
     */
    public function __construct(
        private MemberRegistrationLegalTranslatableService $legal,
        private MemberMaintenanceMessageTranslatableService $maintenance,
    ) {}

    /**
     * 管理保存時の translatable 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        return array_merge(
            $this->legal->validateAdminSettings($settings, $snapshot),
            $this->maintenance->validateAdminSettings($settings, $snapshot),
        );
    }
}
