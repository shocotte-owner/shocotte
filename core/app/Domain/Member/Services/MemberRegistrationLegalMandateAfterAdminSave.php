<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Models\MemberRegistrationLegalVersion;

/**
 * 管理設定保存後の規約版 mandate 発効
 */
final readonly class MemberRegistrationLegalMandateAfterAdminSave
{
    /**
     * @param SettingWriteService                        $settingWrite      設定書き込み
     * @param MemberRegistrationLegalConsent             $legalConsent      規約同意判定
     * @param MemberRegistrationLegalTranslatableService $legalTranslatable 規約 HTML translatable
     */
    public function __construct(
        private SettingWriteService $settingWrite,
        private MemberRegistrationLegalConsent $legalConsent,
        private MemberRegistrationLegalTranslatableService $legalTranslatable,
    ) {}

    /**
     * 設定保存後に呼ぶ。再同意チェックかつ本文変更時のみ新版を発効する。
     *
     * @param SettingSnapshot $before                 保存前snapshot
     * @param SettingSnapshot $after                  保存後snapshot
     * @param boolean         $requestMemberReconsent 再同意を求めるか
     */
    public function runAfterPersist(
        SettingSnapshot $before,
        SettingSnapshot $after,
        bool $requestMemberReconsent,
    ): void {
        $mandateKey = MemberRegistrationLegalSettingKey::MandatedVersionId->value;

        if (! $this->legalConsent->isRequired($after)) {
            $this->settingWrite->saveValues([$mandateKey => '']);

            return;
        }

        $privacyBefore = $this->legalTranslatable->canonicalStoredSnapshot(
            $before->get(MemberRegistrationLegalSettingKey::PrivacyHtml->value, ''),
        );
        $termsBefore = $this->legalTranslatable->canonicalStoredSnapshot(
            $before->get(MemberRegistrationLegalSettingKey::TermsHtml->value, ''),
        );
        $privacyAfter = $this->legalTranslatable->canonicalStoredSnapshot(
            $after->get(MemberRegistrationLegalSettingKey::PrivacyHtml->value, ''),
        );
        $termsAfter = $this->legalTranslatable->canonicalStoredSnapshot(
            $after->get(MemberRegistrationLegalSettingKey::TermsHtml->value, ''),
        );

        $bodyChanged = $privacyBefore !== $privacyAfter
            || $termsBefore !== $termsAfter;

        if (! $bodyChanged || ! $requestMemberReconsent) {
            return;
        }

        $version = MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now(),
            'privacy_html' => $privacyAfter,
            'terms_html' => $termsAfter,
        ]);

        $this->settingWrite->saveValues([
            $mandateKey => (string) $version->id,
        ]);
    }
}
