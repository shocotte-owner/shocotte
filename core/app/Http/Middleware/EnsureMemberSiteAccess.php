<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * 会員サイト共通の利用可否をHTTP応答へ変換する
 */
final class EnsureMemberSiteAccess
{
    /**
     * @param MemberSiteFlags           $siteFlags    会員機能フラグ
     * @param PublicLocaleConfigService $publicLocale 訪問者 locale
     */
    public function __construct(
        private MemberSiteFlags $siteFlags,
        private PublicLocaleConfigService $publicLocale,
    ) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user instanceof User && $user->canAccessBackend()) {
            abort(403, __('public.errors.backend_session_blocks_member'));
        }

        if (! $this->siteFlags->isEnabled()) {
            abort(403, __('public.errors.member_disabled'));
        }

        $visitorLocale = $this->publicLocale->resolveFromRequest($request);
        $maintenance = $this->siteFlags->maintenanceMessage($visitorLocale);
        if ($maintenance !== null) {
            abort(503, $maintenance);
        }

        return $next($request);
    }
}
