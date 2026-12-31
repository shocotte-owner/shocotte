<?php

declare(strict_types=1);

namespace App\Domain\Member\Dto;

use App\Models\User;

/**
 * 会員プロフィールと規約再同意状態
 */
final readonly class MemberProfileResult
{
    /**
     * @param  User                                                          $user                会員ユーザー
     * @param  boolean                                                       $reconsentRequired   規約再同意が必要か
     * @param  array{id: int, privacy_html: string, terms_html: string}|null $mandatedVersion     要同意版
     * @param  boolean                                                       $canAccessBackend    管理画面へ入れるか
     * @param  string                                                        $resolvedAdminLocale 解決済み管理画面 locale
     * @param  array<string, mixed>                                          $memberStatePayload  会員固有状態
     */
    public function __construct(
        public User $user,
        public bool $reconsentRequired,
        public ?array $mandatedVersion,
        public bool $canAccessBackend,
        public string $resolvedAdminLocale,
        public array $memberStatePayload,
    ) {}
}
