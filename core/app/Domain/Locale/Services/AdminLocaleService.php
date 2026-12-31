<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Domain\Authorization\Services\BackendAccessService;
use App\Models\User;
use App\Support\AdminLocale;

/**
 * ユーザーに対する管理画面 locale を解決する
 */
final readonly class AdminLocaleService
{
    /**
     * @param  BackendAccessService $backendAccess 管理画面アクセス判定
     */
    public function __construct(
        private BackendAccessService $backendAccess,
    ) {}

    /**
     * @param  User|null $user 対象ユーザー
     */
    public function resolve(?User $user): string
    {
        if ($user !== null && $this->backendAccess->allows($user)) {
            $preference = $user->admin_locale;
            if ($preference !== null && $preference !== '') {
                return AdminLocale::normalize($preference);
            }
        }

        return AdminLocale::defaultLocale();
    }
}
