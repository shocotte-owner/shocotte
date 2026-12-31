<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Authorization\Actions\LogoutWebUserAction;
use App\Domain\Authorization\Actions\ResolveAuthenticatedUserAction;
use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 認証状態の取得とログアウト
 *
 * ログインは Sanctum stateful（Cookie）。Next は同一オリジンで /sanctum/csrf-cookie →
 * /login を叩いてセッションを確立し、以降は Cookie で認証される
 */
readonly class AuthController
{
    /**
     * 依存注入
     *
     * @param  ResolveAuthenticatedUserAction $resolveUser          認証ユーザー状態
     * @param  LogoutWebUserAction            $logoutUser           ログアウト
     * @param  ResolveVisitorLocaleAction     $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ResolveAuthenticatedUserAction $resolveUser,
        private LogoutWebUserAction $logoutUser,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 現在の認証ユーザと ability を返す
     *
     * 未ログインなら user=null・abilities=[] を返す（フロントはこれで UI を出し分ける）
     *
     * @param  Request $request HTTP リクエスト
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json([
                'user' => null,
                'abilities' => [],
            ]);
        }

        $result = $this->resolveUser->execute(
            $user,
            $this->resolveVisitorLocale->execute($request),
        );

        return response()->json([
            'user' => UserResource::make($result->user)->resolve(),
            'abilities' => $result->abilities,
        ]);
    }

    /**
     * ログアウト（セッション破棄）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->logoutUser->execute(
            $user instanceof User ? $user : null,
            $request->ip(),
        );

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => __('public.errors.logged_out')]);
    }
}
