<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Setting\Services\PublicSettingsService;
use Illuminate\Http\Request;

/**
 * 公開可設定のみ key => value
 *
 * 会員ログイン履歴表示フラグは会員 OFF 時に強制で無効化する。
 * 規約同意必須フラグは派生キーとして付与する。
 * メール確認フラグは会員 OFF 時に強制で無効化する。
 * nav_items の label は訪問者 locale で 1 値に解決する
 */
final readonly class ListPublicSettingsAction
{
    /**
     * @param PublicSettingsService $publicSettings 公開設定
     */
    public function __construct(private PublicSettingsService $publicSettings) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function execute(Request $request): array
    {
        return $this->publicSettings->resolve($request);
    }
}
