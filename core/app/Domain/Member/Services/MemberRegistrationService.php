<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Exceptions\MemberEmailAlreadyInUse;
use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentRequired;
use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Enums\RoleSlug;
use App\Models\User;

/**
 * 会員登録の永続化
 */
final readonly class MemberRegistrationService
{
    /**
     * @param  MemberRegistrationLegalConsentPersister $legalConsentPersister 規約同意記録
     * @param  MemberRegistrationLegalConsent          $legalConsent          規約同意判定
     */
    public function __construct(
        private MemberRegistrationLegalConsentPersister $legalConsentPersister,
        private MemberRegistrationLegalConsent $legalConsent,
    ) {}

    /**
     * 会員を作成して登録時規約同意を保存する
     *
     * @param array<string, mixed> $data 検証済み属性
     *
     * @throws MemberEmailAlreadyInUse                 メールアドレスが使用済みの場合.
     * @throws MemberRegistrationLegalConsentRequired 必須の規約同意が不足している場合.
     */
    public function register(array $data): User
    {
        $this->ensureRequiredLegalConsent($data);

        if (User::withTrashed()->where('email', $data['email'])->exists()) {
            throw new MemberEmailAlreadyInUse;
        }

        $user = User::query()->create([
            'name' => $data['name'] ?? null,
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => RoleSlug::Customer,
        ]);

        $this->legalConsentPersister->recordForNewMember($user);

        return $user->refresh();
    }

    /**
     * 必須の規約同意が揃っていることを保証する
     *
     * @param  array<string, mixed> $data 検証済み属性
     *
     * @throws MemberRegistrationLegalConsentRequired 必須の規約同意が不足している場合.
     */
    private function ensureRequiredLegalConsent(array $data): void
    {
        if (! $this->legalConsent->isRequired()) {
            return;
        }

        $missing = [];
        foreach (['agree_privacy', 'agree_terms'] as $key) {
            if (! array_key_exists($key, $data)) {
                $missing[] = $key;
            }
        }

        if ($missing !== []) {
            throw new MemberRegistrationLegalConsentRequired($missing);
        }
    }
}
