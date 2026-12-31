<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\Locale\Services\AdminLocaleApplicationService;
use App\Domain\User\Dto\UserResourceResult;
use App\Domain\User\Services\UserResourceService;
use App\Domain\User\Services\UserWriteService;
use App\Models\User;

/** ログイン中ユーザーの管理 UI locale（admin_locale）更新 */
final readonly class UpdateUserAdminLocaleAction
{
    /**
     * @param  UserWriteService              $userWrite        ユーザー書き込み
     * @param  UserResourceService           $userResource     ユーザー出力状態
     * @param  AdminLocaleApplicationService $localeApplicator 管理 locale 適用
     */
    public function __construct(
        private UserWriteService $userWrite,
        private UserResourceService $userResource,
        private AdminLocaleApplicationService $localeApplicator,
    ) {}

    /**
     * @param  User        $user   対象ユーザ
     * @param  string|null $locale 正規化済み locale（null で未設定）
     */
    public function execute(User $user, ?string $locale): UserResourceResult
    {
        $updated = $this->userWrite->updateAdminLocale($user, $locale);
        $result = $this->userResource->resolve($updated);
        $this->localeApplicator->apply($result->resolvedAdminLocale);

        return $result;
    }
}
