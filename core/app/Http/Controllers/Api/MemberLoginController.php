<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\AuthenticateMemberAction;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Exceptions\BackendAccountMemberLoginUnavailable;
use App\Domain\Member\Exceptions\InvalidMemberCredentials;
use App\Domain\Member\Exceptions\MemberEmailVerificationRequired;
use App\Domain\Member\Exceptions\MemberLoginDisabled;
use App\Domain\Member\Exceptions\MemberLoginThrottled;
use App\Http\Requests\MemberLoginRequest;
use App\Http\Resources\MemberLoginResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

/**
 * 公開サイト（会員）ログイン
 *
 * 管理ログイン（/api/admin/login）とは別系統。バックエンドに入れるアカウント（管理者・編集者）は
 * 会員ログインでは受け付けない。管理者は管理ログインを使う
 */
readonly class MemberLoginController
{
    /**
     * @param  AuthenticateMemberAction   $authenticateMember   会員ログイン
     * @param  ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private AuthenticateMemberAction $authenticateMember,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 会員ログイン
     * - バックエンドアカウント（管理者・編集者）は 403 で弾き、成功時はユーザーを返す
     * - 試行回数が上限を超えたら 429
     *
     * @param  MemberLoginRequest $request HTTP リクエスト
     */
    public function store(MemberLoginRequest $request): JsonResponse
    {
        try {
            $profile = $this->authenticateMember->execute(
                $request->validated(),
                $request->boolean('remember'),
                new MemberLoginContext($request->userAgent(), $request->ip()),
                $this->resolveVisitorLocale->execute($request),
            );
        } catch (MemberLoginThrottled $e) {
            throw ValidationException::withMessages([
                'email' => [__('public.errors.too_many_login_attempts', ['seconds' => $e->retryAfterSeconds])],
            ])->status(429);
        } catch (InvalidMemberCredentials) {
            throw ValidationException::withMessages([
                'email' => [__('public.errors.invalid_credentials')],
            ]);
        } catch (BackendAccountMemberLoginUnavailable) {
            self::invalidateSession($request);

            return response()->json([
                'message' => __('public.errors.member_login_unavailable_for_backend'),
            ], 403);
        } catch (MemberLoginDisabled) {
            self::invalidateSession($request);

            return response()->json([
                'message' => __('public.errors.member_account_login_stopped'),
            ], 403);
        } catch (MemberEmailVerificationRequired) {
            $request->session()->regenerate();

            throw ValidationException::withMessages([
                'email' => [__('public.errors.email_verification_required')],
            ]);
        }

        $request->session()->regenerate();

        return response()->json([
            'user' => MemberLoginResource::make($profile)->resolve(),
        ]);
    }

    /**
     * 失敗した認証セッションを破棄する
     *
     * @param  MemberLoginRequest $request HTTP リクエスト
     */
    private static function invalidateSession(MemberLoginRequest $request): void
    {
        if (! $request->hasSession()) {
            return;
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}
