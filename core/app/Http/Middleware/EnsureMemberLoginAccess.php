<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Member\Policies\MemberSiteFlags;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * 会員ログインAPIの利用可否をHTTP応答へ変換する
 */
final class EnsureMemberLoginAccess
{
    /**
     * @param MemberSiteFlags $siteFlags 会員機能フラグ
     */
    public function __construct(private MemberSiteFlags $siteFlags) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $this->siteFlags->isLoginEnabled()) {
            abort(403, __('public.errors.member_login_disabled'));
        }

        return $next($request);
    }
}
