<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Domain\Authorization\Services\BackendAccessService;
use App\Domain\Locale\Services\AdminLocaleService;
use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Member\Policies\MemberRegistrationLegalReconsentState;
use App\Domain\User\Dto\UserResourceResult;
use App\Models\User;

/**
 * ユーザー API 出力に必要な状態を事前計算する
 */
final readonly class UserResourceService
{
    /**
     * @param  BackendAccessService                  $backendAccess 管理画面アクセス判定
     * @param  AdminLocaleService                    $adminLocale   管理画面 locale 解決
     * @param  MemberRegistrationLegalReconsentState $reconsent     会員再同意状態
     * @param  PublicLocaleConfigService             $publicLocale  公開 locale 解決
     */
    public function __construct(
        private BackendAccessService $backendAccess,
        private AdminLocaleService $adminLocale,
        private MemberRegistrationLegalReconsentState $reconsent,
        private PublicLocaleConfigService $publicLocale,
    ) {}

    /**
     * @param  User        $user          対象ユーザー
     * @param  string|null $visitorLocale 訪問者 locale（省略時は主言語）
     */
    public function resolve(User $user, ?string $visitorLocale = null): UserResourceResult
    {
        $locale = $visitorLocale ?? $this->publicLocale->primaryLocale();

        return new UserResourceResult(
            user: $user,
            canAccessBackend: $this->backendAccess->allows($user),
            isAdminRole: $user->isAdminRole(),
            resolvedAdminLocale: $this->adminLocale->resolve($user),
            memberStatePayload: $this->reconsent->memberPayload($user, $locale),
        );
    }
}
