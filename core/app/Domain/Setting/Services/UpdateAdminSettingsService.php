<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Services\MemberRegistrationLegalMandateAfterAdminSave;
use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\ThemeImport\Services\ThemeTopLayoutAfterAdminSave;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * 管理設定更新ユースケースのI/O境界
 */
final readonly class UpdateAdminSettingsService
{
    /**
     * @param SettingInputNormalizer                       $inputNormalizer    入力正規化
     * @param SettingValidationService                     $settingValidation  意味検証
     * @param SettingTranslatableWriteMerger               $translatableMerger 既存 locale 保全
     * @param SettingReadService                           $settingRead        設定読取
     * @param SettingWriteService                          $settingWrite       設定書込
     * @param MemberRegistrationLegalMandateAfterAdminSave $legalMandate       規約mandate
     * @param ThemeTopLayoutAfterAdminSave                 $topLayout          テーマ切替時の TOP 退避・復元
     * @param ActivityLogWriteService                      $activityLogWrite   操作履歴
     * @param AdminTwoFactorSettingsChangeService          $twoFactorChange    認証設定の変更
     */
    public function __construct(
        private SettingInputNormalizer $inputNormalizer,
        private SettingValidationService $settingValidation,
        private SettingTranslatableWriteMerger $translatableMerger,
        private SettingReadService $settingRead,
        private SettingWriteService $settingWrite,
        private MemberRegistrationLegalMandateAfterAdminSave $legalMandate,
        private ThemeTopLayoutAfterAdminSave $topLayout,
        private ActivityLogWriteService $activityLogWrite,
        private AdminTwoFactorSettingsChangeService $twoFactorChange,
    ) {}

    /**
     * @param UpdateAdminSettingsInput $input 更新入力
     * @return Collection<int, AdminSettingData>
     *
     * @throws Throwable Transaction内の処理に失敗した場合.
     */
    public function update(UpdateAdminSettingsInput $input): Collection
    {
        $settings = $this->inputNormalizer->normalize($input->settings);
        /** @var array{key: string, enabled: string, version: int}|null $issued */
        $issued = null;

        DB::transaction(function () use ($input, $settings, &$issued): void {
            $before = $this->settingRead->snapshot(lockForUpdate: true);

            $this->settingValidation->validate($settings, $before);
            $settings = $this->translatableMerger->mergeIncoming($settings, $before);
            $after = $before->with($settings);
            if ($this->twoFactorChange->differs($before, $settings)) {
                $actor = User::query()->findOrFail($input->actorId);
                $this->twoFactorChange->assertProven($actor, $before, $settings);
                $this->settingWrite->saveProvenTwoFactorValues($settings);
                $issued = $this->twoFactorChange->commit($actor, $before, $settings, $input->clientIp);
            } else {
                $this->settingWrite->saveValues($settings);
            }
            $this->legalMandate->runAfterPersist(
                $before,
                $after,
                $input->requestMemberReconsent,
            );
            $this->topLayout->runAfterPersist($before, $after);
            $this->activityLogWrite->log(
                'settings.updated',
                context: ['keys' => array_keys($settings)],
                actorId: $input->actorId,
            );
        });

        if (is_array($issued)) {
            $this->twoFactorChange->applySession(
                User::query()->findOrFail($input->actorId),
                $issued,
            );
        }

        return $this->settingRead->listAdmin();
    }
}
