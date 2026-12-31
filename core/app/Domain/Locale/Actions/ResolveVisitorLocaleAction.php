<?php

declare(strict_types=1);

namespace App\Domain\Locale\Actions;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use Illuminate\Http\Request;

/**
 * HTTP リクエストから訪問者向け公開 locale を解決する
 */
final readonly class ResolveVisitorLocaleAction
{
    /**
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale 設定
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * @param Request $request HTTP リクエスト
     */
    public function execute(Request $request): string
    {
        return $this->publicLocaleConfig->resolveFromRequest($request);
    }
}
