<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Exceptions\BackendAccountMemberLoginUnavailable;
use App\Domain\Member\Exceptions\InvalidMemberCredentials;
use App\Domain\Member\Exceptions\MemberEmailVerificationRequired;
use App\Domain\Member\Exceptions\MemberLoginDisabled;
use App\Domain\Member\Policies\MemberEmailVerification;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

/**
 * 会員Webガードの認証操作
 */
final readonly class MemberAuthenticationService
{
    /**
     * @param  MemberEmailVerification $emailVerification メール確認判定
     */
    public function __construct(
        private MemberEmailVerification $emailVerification,
    ) {}

    /**
     * 資格情報を検証して会員Webセッションを開始する
     *
     * @param  array<string, mixed> $credentials 資格情報
     * @param  boolean              $remember    ログイン状態を保持するか
     *
     * @throws InvalidMemberCredentials                 資格情報が一致しない場合.
     * @throws BackendAccountMemberLoginUnavailable     バックエンドアカウントの場合.
     * @throws MemberLoginDisabled                      ログイン不可フラグが付いている場合.
     * @throws MemberEmailVerificationRequired          メール確認が必要な場合.
     */
    public function authenticate(array $credentials, bool $remember): User
    {
        $guard = Auth::guard('web');
        if (! $guard->attempt($credentials, $remember)) {
            throw new InvalidMemberCredentials;
        }

        $user = $guard->user();
        if (! $user instanceof User) {
            $guard->logout();

            throw new InvalidMemberCredentials;
        }

        if ($user->canAccessBackend()) {
            $guard->logout();

            throw new BackendAccountMemberLoginUnavailable;
        }

        if ($user->isLoginDisabled()) {
            $guard->logout();

            throw new MemberLoginDisabled;
        }

        if ($this->emailVerification->blocksLogin($user)) {
            $guard->logout();

            throw new MemberEmailVerificationRequired;
        }

        return $user;
    }

    /**
     * 登録済み会員のWebセッションを認証状態にする
     *
     * @param  User $user 対象会員
     */
    public function login(User $user): void
    {
        Auth::guard('web')->login($user);
    }

    /**
     * 会員Webセッションの認証状態を解除する
     */
    public function logout(): void
    {
        Auth::guard('web')->logout();
    }
}
