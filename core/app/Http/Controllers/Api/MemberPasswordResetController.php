<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\CompleteMemberPasswordResetAction;
use App\Domain\Member\Actions\SendMemberPasswordResetAction;
use App\Domain\Member\Exceptions\InvalidMemberPasswordReset;
use App\Http\Requests\MemberPasswordResetCompleteRequest;
use App\Http\Requests\MemberPasswordResetSendRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

/**
 * 会員（カスタマー）向けパスワード再設定
 *
 * 列挙抑止のため送信 API は常に 200 で ok を返す。存在しないメールでも同じ応答。
 */
readonly class MemberPasswordResetController
{
    /**
     * 依存注入
     *
     * @param  SendMemberPasswordResetAction     $sendMemberPasswordReset     再設定メール送信.
     * @param  CompleteMemberPasswordResetAction $completeMemberPasswordReset 再設定完了.
     * @param  ResolveVisitorLocaleAction        $resolveVisitorLocale        訪問者 locale
     */
    public function __construct(
        private SendMemberPasswordResetAction $sendMemberPasswordReset,
        private CompleteMemberPasswordResetAction $completeMemberPasswordReset,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /** 再設定メール送信要求
     *
     * @param  MemberPasswordResetSendRequest $request HTTP リクエスト.
     */
    public function send(MemberPasswordResetSendRequest $request): JsonResponse
    {
        $this->sendMemberPasswordReset->execute(
            (string) $request->validated('email'),
            $this->resolveVisitorLocale->execute($request),
        );

        return response()->json(['ok' => true]);
    }

    /** トークンと新パスワードで再設定を完了
     *
     * @param  MemberPasswordResetCompleteRequest $request HTTP リクエスト.
     */
    public function complete(MemberPasswordResetCompleteRequest $request): JsonResponse
    {
        try {
            $this->completeMemberPasswordReset->execute(
                (string) $request->validated('email'),
                (string) $request->validated('token'),
                (string) $request->validated('password'),
                (string) $request->validated('password_confirmation'),
            );
        } catch (InvalidMemberPasswordReset) {
            throw ValidationException::withMessages([
                'email' => [__('public.errors.password_reset_link_invalid')],
            ]);
        }

        return response()->json(['ok' => true]);
    }
}
