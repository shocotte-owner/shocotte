<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\ResendMemberEmailVerificationAction;
use App\Http\Requests\MemberEmailVerificationResendRequest;
use Illuminate\Http\JsonResponse;

/**
 * 会員メール確認通知の再送
 *
 * 列挙抑止のため常に ok を返す
 */
readonly class MemberEmailVerificationResendController
{
    /**
     * @param  ResendMemberEmailVerificationAction $resend               再送
     * @param  ResolveVisitorLocaleAction          $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ResendMemberEmailVerificationAction $resend,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * @param  MemberEmailVerificationResendRequest $request HTTP リクエスト
     */
    public function store(MemberEmailVerificationResendRequest $request): JsonResponse
    {
        $this->resend->execute(
            (string) $request->validated('email'),
            $this->resolveVisitorLocale->execute($request),
        );

        return response()->json(['ok' => true]);
    }
}
