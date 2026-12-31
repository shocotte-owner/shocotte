<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Locale\Actions\LoadAdminI18nAction;
use App\Domain\User\Actions\UpdateUserAdminLocaleAction;
use App\Http\Requests\AdminLocaleUpdateRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\AdminLocale;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理 UI 辞書とユーザー毎 locale 切替
 */
readonly class AdminI18nController
{
    /**
     * 依存注入
     *
     * @param  LoadAdminI18nAction         $loadAdminI18n         管理 i18n 読込
     * @param  UpdateUserAdminLocaleAction $updateUserAdminLocale Admin locale 更新
     */
    public function __construct(
        private LoadAdminI18nAction $loadAdminI18n,
        private UpdateUserAdminLocaleAction $updateUserAdminLocale,
    ) {}

    /**
     * 解決済 locale の辞書と利用可能 locale 一覧
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $result = $this->loadAdminI18n->execute($user instanceof User ? $user : null);

        // 辞書キーは lang ファイルの表記を維持する（列挙 slug の snake_case 等）。
        // Wire のトップレベルだけ camelCase 化する。
        $payload = ApiCase::toCamelKeys([
            'locale' => $result->locale,
            'app_locale' => $result->appLocale,
            'app_timezone' => $result->appTimezone,
            'available_locales' => $result->availableLocales,
            'list_per_page' => $result->listPerPage,
        ]);
        $payload['translations'] = $result->translations;

        return response()->json($payload);
    }

    /**
     * ログイン中ユーザーの admin_locale を更新
     *
     * @param  AdminLocaleUpdateRequest $request HTTP リクエスト.
     */
    public function updateLocale(AdminLocaleUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $raw = $request->validated('adminLocale');
        $normalized = ($raw === null || $raw === '')
            ? null
            : AdminLocale::normalize((string) $raw);

        $result = $this->updateUserAdminLocale->execute($user, $normalized);

        return ApiCase::json([
            'user' => UserResource::make($result)->resolve(),
        ]);
    }
}
