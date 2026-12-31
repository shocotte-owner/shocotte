<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\User;

/**
 * 会員登録時の規約版スナップショット保存
 */
final readonly class MemberRegistrationLegalConsentPersister
{
    /**
     * @param  SettingReadService                         $settingRead       設定読取
     * @param  MemberRegistrationLegalConsent             $legalConsent      規約同意判定
     * @param  MemberRegistrationLegalTranslatableService $legalTranslatable 規約 HTML translatable
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberRegistrationLegalConsent $legalConsent,
        private MemberRegistrationLegalTranslatableService $legalTranslatable,
    ) {}

    /**
     * 新規会員に対し現行設定文面の版へ同意済みとして記録する
     *
     * 規約同意が必須でない構成では何もしない
     *
     * @param  User $user 新規会員
     */
    public function recordForNewMember(User $user): void
    {
        if (! $this->legalConsent->isRequired()) {
            return;
        }

        $privacy = $this->legalTranslatable->canonicalStoredSnapshot(
            $this->settingRead->value(
                MemberRegistrationLegalSettingKey::PrivacyHtml->value,
                '',
            ),
        );
        $terms = $this->legalTranslatable->canonicalStoredSnapshot(
            $this->settingRead->value(
                MemberRegistrationLegalSettingKey::TermsHtml->value,
                '',
            ),
        );

        $version = $this->resolveOrCreateVersion($privacy, $terms);

        $user->forceFill([
            'member_registration_legal_version_id' => $version->id,
            'member_registration_legal_consented_at' => now(),
        ])->save();
    }

    /**
     * 文面が直近版と一致すれば再利用し、変わっていれば新版を発行する
     *
     * @param  string $privacyHtml プライバシー HTML
     * @param  string $termsHtml   規約 HTML
     */
    private function resolveOrCreateVersion(
        string $privacyHtml,
        string $termsHtml,
    ): MemberRegistrationLegalVersion {
        $latest = MemberRegistrationLegalVersion::query()
            ->orderByDesc('effective_at')
            ->orderByDesc('id')
            ->first();

        if (
            $latest !== null
            && $latest->privacy_html === $privacyHtml
            && $latest->terms_html === $termsHtml
        ) {
            return $latest;
        }

        return MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now(),
            'privacy_html' => $privacyHtml,
            'terms_html' => $termsHtml,
        ]);
    }
}
