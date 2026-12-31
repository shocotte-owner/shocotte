<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\SessionGuard;
use Illuminate\Support\Facades\Auth;
use LogicException;

/**
 * Web ガードの認証操作（管理ログイン / 共通ログアウト）
 */
final class WebAuthenticationService
{
    /**
     * 資格情報で Web セッションを開始する
     *
     * @param  array{email: string, password: string} $credentials 資格情報
     * @param  boolean                                $remember    ログイン状態を保持するか
     */
    public function attempt(array $credentials, bool $remember): ?User
    {
        $guard = $this->webGuard();
        if (! $guard->attempt($credentials, $remember)) {
            return null;
        }

        $user = $guard->user();

        return $user instanceof User ? $user : null;
    }

    /**
     * 資格情報だけを確認する。guard は未認証のまま
     *
     * @param  array{email: string, password: string} $credentials 資格情報
     */
    public function validateCredentials(array $credentials): ?User
    {
        $guard = $this->webGuard();
        if (! $guard->validate($credentials)) {
            return null;
        }

        $user = $guard->getLastAttempted();

        return $user instanceof User ? $user : null;
    }

    /**
     * 追加認証の完了後に Web セッションを開始する
     *
     * remember はこの最終段階だけで適用する。
     *
     * @param  User    $user     対象
     * @param  boolean $remember ログイン状態を保持するか
     */
    public function login(User $user, bool $remember = false): void
    {
        $this->webGuard()->login($user, $remember);
    }

    /** Web セッションの認証状態を解除する */
    public function logout(): void
    {
        $this->webGuard()->logout();
    }

    /**
     * 他端末の remember を無効化する（database セッションなら他行も削除する）
     *
     * @param string $password 今回のログインで通ったパスワード
     *
     * @throws AuthenticationException パスワードが現ユーザーと一致しない
     */
    public function logoutOtherDevices(string $password): void
    {
        $guard = $this->webGuard();
        $guard->logoutOtherDevices($password);
        $this->storeSessionPasswordHash($guard);
    }

    /**
     * 再ハッシュ後のパスワードをセッションへ書き戻す
     *
     * ログイン時に書かれたハッシュのままだと、次のリクエストは未ログインになる
     *
     * @param SessionGuard $guard ログイン中の Web ガード
     */
    private function storeSessionPasswordHash(SessionGuard $guard): void
    {
        $user = $guard->user();
        if (! $user instanceof User) {
            return;
        }

        $passwordHash = $user->getAuthPassword();
        if (! is_string($passwordHash) || $passwordHash === '') {
            return;
        }

        $guard->getSession()->put(
            'password_hash_'.Auth::getDefaultDriver(),
            $guard->hashPasswordForCookie($passwordHash),
        );
    }

    /** Web ガードを SessionGuard として返す */
    private function webGuard(): SessionGuard
    {
        $guard = Auth::guard('web');
        if (! $guard instanceof SessionGuard) {
            throw new LogicException('The web auth guard must be a session guard.');
        }

        return $guard;
    }
}
