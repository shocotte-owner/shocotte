<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Authorization\Services\BackendAccessService;
use App\Domain\Locale\Services\AdminLocaleService;
use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\Member\Exceptions\MemberEmailAlreadyInUse;
use App\Domain\Member\Policies\MemberRegistrationLegalReconsentState;
use App\Models\User;

/**
 * 会員プロフィールの取得と更新
 */
final readonly class MemberProfileService
{
    /**
     * @param  MemberRegistrationLegalReconsentState $reconsentState 再同意状態
     * @param  BackendAccessService                  $backendAccess  管理画面アクセス判定
     * @param  AdminLocaleService                    $adminLocale    管理画面 locale 解決
     * @param  PublicLocaleConfigService             $publicLocale   公開 locale 解決
     */
    public function __construct(
        private MemberRegistrationLegalReconsentState $reconsentState,
        private BackendAccessService $backendAccess,
        private AdminLocaleService $adminLocale,
        private PublicLocaleConfigService $publicLocale,
    ) {}

    /**
     * 現在のプロフィール状態を返す
     *
     * @param  User        $user          対象会員
     * @param  string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function show(User $user, ?string $visitorLocale = null): MemberProfileResult
    {
        return $this->result($user, $visitorLocale);
    }

    /**
     * プロフィールを更新して現在状態を返す
     *
     * @param  User                 $user          対象会員
     * @param  array<string, mixed> $attributes    検証済み属性
     * @param  string|null          $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function update(
        User $user,
        array $attributes,
        ?string $visitorLocale = null,
    ): MemberProfileResult {
        $email = $attributes['email'] ?? null;
        if (
            is_string($email)
            && User::withTrashed()
                ->where('email', $email)
                ->where('id', '!=', $user->id)
                ->exists()
        ) {
            throw new MemberEmailAlreadyInUse;
        }

        $user->update($attributes);

        return $this->result($user, $visitorLocale);
    }

    /**
     * Resourceへ渡すプロフィール結果を構築する
     *
     * @param  User        $user          対象会員
     * @param  string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    private function result(User $user, ?string $visitorLocale = null): MemberProfileResult
    {
        $locale = $visitorLocale ?? $this->publicLocale->primaryLocale();
        $reconsentRequired = $this->reconsentState->memberNeedsReconsent($user);
        $mandatedVersion = $reconsentRequired
            ? $this->reconsentState->mandatedVersionPayload($locale)
            : null;

        return new MemberProfileResult(
            user: $user,
            reconsentRequired: $reconsentRequired,
            mandatedVersion: $mandatedVersion,
            canAccessBackend: $this->backendAccess->allows($user),
            resolvedAdminLocale: $this->adminLocale->resolve($user),
            memberStatePayload: $this->memberStatePayload(
                $reconsentRequired,
                $mandatedVersion,
            ),
        );
    }

    /**
     * @param  boolean                                                       $reconsentRequired 再同意が必要か
     * @param  array{id: int, privacy_html: string, terms_html: string}|null $mandatedVersion   要同意版
     * @return array<string, mixed>
     */
    private function memberStatePayload(
        bool $reconsentRequired,
        ?array $mandatedVersion,
    ): array {
        $payload = [
            'member_registration_legal_reconsent_required' => $reconsentRequired,
        ];
        if ($reconsentRequired) {
            $payload['member_registration_legal_mandated_version'] = $mandatedVersion;
        }

        return $payload;
    }
}
