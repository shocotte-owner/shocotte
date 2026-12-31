<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Locale\Services\AdminLocaleApplicationService;
use App\Domain\Locale\Services\AdminLocaleService;
use App\Models\User;
use App\Support\AdminLocale;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** 管理 API（/api/admin/*）で App ロケールを Admin locale に設定する */
class SetAdminLocale
{
    /**
     * @param AdminLocaleService            $adminLocale      管理 locale 解決
     * @param AdminLocaleApplicationService $localeApplicator オーバーレイ込み適用
     */
    public function __construct(
        private AdminLocaleService $adminLocale,
        private AdminLocaleApplicationService $localeApplicator,
    ) {}

    /**
     * リクエスト処理
     *
     * @param  Request $request HTTP リクエスト.
     * @param  Closure $next    次のミドルウェア.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (AdminLocale::isAdminApiPath($request)) {
            $user = $request->user();
            $this->localeApplicator->apply(
                $this->adminLocale->resolve($user instanceof User ? $user : null),
            );
        }

        return $next($request);
    }
}
