<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentUnavailable;
use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Member\Policies\MemberRegistrationLegalReconsentState;
use App\Models\User;

/**
 * 会員の規約再同意記録
 */
final readonly class MemberRegistrationLegalConsentService
{
    /**
     * @param  MemberRegistrationLegalReconsentState $reconsentState 再同意状態
     * @param  MemberRegistrationLegalConsent        $legalConsent   規約同意判定
     */
    public function __construct(
        private MemberRegistrationLegalReconsentState $reconsentState,
        private MemberRegistrationLegalConsent $legalConsent,
    ) {}

    /**
     * mandate版への同意を記録する
     *
     * @param  User $user 対象会員
     *
     * @throws MemberRegistrationLegalConsentUnavailable 再同意を記録できない場合.
     */
    public function recordMandatedConsent(User $user): User
    {
        if (
            ! $this->reconsentState->memberNeedsReconsent($user)
            || ! $this->legalConsent->isRequired()
        ) {
            throw new MemberRegistrationLegalConsentUnavailable;
        }

        $mandateId = $this->reconsentState->mandatedVersionId();
        if ($mandateId === null) {
            throw new MemberRegistrationLegalConsentUnavailable;
        }

        $user->forceFill([
            'member_registration_legal_version_id' => $mandateId,
            'member_registration_legal_consented_at' => now(),
        ])->save();

        return $user->refresh();
    }
}
