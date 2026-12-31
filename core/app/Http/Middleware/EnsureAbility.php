<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Contracts\AuthorizationGate;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * ability 単位でルートを保護するミドルウェア
 *
 * routes/api.php の管理 API グループに `ability:{slug}` として付ける。認可の判断は
 * AuthorizationGate 実装に委ねるため、モジュールの有無で分岐しない
 */
class EnsureAbility
{
    /**
     * @param  AuthorizationGate $gate 認可ゲート実装.
     */
    public function __construct(private readonly AuthorizationGate $gate) {}

    /**
     * ability に応じてリクエストを許可または拒否する
     *
     * @param  Request $request HTTP リクエスト.
     * @param  Closure $next    次のミドルウェア.
     * @param  string  $ability App\Enums\Ability の value（slug）.
     */
    public function handle(Request $request, Closure $next, string $ability): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401, __('admin.errors.unauthenticated'));
        }

        if (! $this->gate->can($user, $ability)) {
            abort(403, __('admin.errors.forbidden'));
        }

        return $next($request);
    }
}
