<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Locale\Services\PublicLocaleService;
use App\Support\PublicLocale;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** 会員・公開フォーム・EC 公開 API で App ロケールと public.validation を適用する */
readonly class SetPublicLocale
{
    /**
     * @param  PublicLocaleService $publicLocale 公開 locale 解決
     */
    public function __construct(
        private PublicLocaleService $publicLocale,
    ) {}

    /**
     * リクエスト処理
     *
     * @param  Request $request HTTP リクエスト.
     * @param  Closure $next    次のミドルウェア.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (PublicLocale::shouldApply($request)) {
            PublicLocale::apply($this->publicLocale->resolve($request));
        }

        return $next($request);
    }
}
