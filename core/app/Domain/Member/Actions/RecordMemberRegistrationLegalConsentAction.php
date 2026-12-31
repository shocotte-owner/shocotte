<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentUnavailable;
use App\Domain\Member\Services\MemberProfileService;
use App\Domain\Member\Services\MemberRegistrationLegalConsentService;
use App\Models\User;

/**
 * mandate 版への会員再同意を記録する
 */
final readonly class RecordMemberRegistrationLegalConsentAction
{
    /**
     * @param  MemberRegistrationLegalConsentService $consent 規約再同意記録
     * @param  MemberProfileService                  $profile プロフィール取得
     */
    public function __construct(
        private MemberRegistrationLegalConsentService $consent,
        private MemberProfileService $profile,
    ) {}

    /**
     * @param  User        $user          対象会員
     * @param  string|null $visitorLocale 訪問者 locale（省略時は主言語）
     *
     * @throws MemberRegistrationLegalConsentUnavailable 再同意を記録できない場合.
     */
    public function execute(User $user, ?string $visitorLocale = null): MemberProfileResult
    {
        $updated = $this->consent->recordMandatedConsent($user);

        return $this->profile->show($updated, $visitorLocale);
    }
}
