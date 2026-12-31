<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\WithdrawMemberAction;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * 会員退会
 */
readonly class MemberWithdrawController
{
    /**
     * 依存注入
     *
     * @param  WithdrawMemberAction       $withdrawMember       会員退会
     * @param  ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private WithdrawMemberAction $withdrawMember,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * 退会（個人情報匿名化 + アカウント無効化 + ログアウト）
     *
     * @param Request $request HTTP リクエスト
     *
     * @throws Throwable 退会処理が失敗した場合.
     */
    public function store(Request $request): JsonResponse
    {
        $this->withdrawMember->execute(
            AuthenticatedUser::require($request),
            $this->resolveVisitorLocale->execute($request),
        );
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['ok' => true]);
    }
}
