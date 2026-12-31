<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * 管理画面の Cookie セッションだけを通し、PAT と MCP OAuth は拒否する
 */
class EnsureAdminCookieAuth
{
    /**
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $token = $request->bearerToken();
        if ($user?->currentAccessToken() instanceof PersonalAccessToken) {
            return $this->reject();
        }
        if (is_string($token) && $token !== '') {
            return $this->reject();
        }

        return $next($request);
    }

    /**
     * PAT と MCP OAuth を拒否する
     */
    private function reject(): Response
    {
        return response()->json([
            'message' => __('admin.errors.forbidden'),
            'errorCode' => 'cookieAuthRequired',
        ], 403)->header('Cache-Control', 'no-store');
    }
}
