<?php

declare(strict_types=1);

namespace App\Domain\User\Dto;

use App\Models\User;

/**
 * ユーザー API 出力用の計算済み状態
 */
final readonly class UserResourceResult
{
    /**
     * @param  User                 $user                対象ユーザー
     * @param  boolean              $canAccessBackend    管理画面へ入れるか
     * @param  boolean              $isAdminRole         割当ロールの slug が admin か
     * @param  string               $resolvedAdminLocale 解決済み管理画面 locale
     * @param  array<string, mixed> $memberStatePayload  会員固有状態
     */
    public function __construct(
        public User $user,
        public bool $canAccessBackend,
        public bool $isAdminRole,
        public string $resolvedAdminLocale,
        public array $memberStatePayload,
    ) {}
}
