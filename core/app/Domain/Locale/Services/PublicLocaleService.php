<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use Illuminate\Http\Request;

/**
 * 公開 Web / 会員 API の表示言語を解決する
 */
final readonly class PublicLocaleService
{
    /**
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale 設定
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * 公開 locale を解決する
     *
     * @param Request $request HTTP リクエスト（ヘッダ・Cookie 解決用）
     */
    public function resolve(Request $request): string
    {
        return $this->publicLocaleConfig->resolveFromRequest($request);
    }
}
