<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Request;

/** 認証済みユーザー取得（未認証は 401） */
final class AuthenticatedUser
{
    /**
     * 認証済みユーザー ID を返す
     *
     * @param  Request $request HTTP リクエスト
     */
    public static function id(Request $request): int
    {
        return self::require($request)->id;
    }

    /**
     * 認証済みユーザーを返す
     *
     * @param  Request $request HTTP リクエスト
     */
    public static function require(Request $request): User
    {
        $user = $request->user();
        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }
}
