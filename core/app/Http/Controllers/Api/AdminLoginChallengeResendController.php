<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Authorization\Actions\ResendAdminEnrollmentEmailAction;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Http\Resources\AdminLoginChallengeResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理ログインの登録メール確認コード再送
 */
readonly class AdminLoginChallengeResendController
{
    /**
     * @param ResendAdminEnrollmentEmailAction $resend 登録メール再送
     */
    public function __construct(
        private ResendAdminEnrollmentEmailAction $resend,
    ) {}

    /**
     * 同じブラウザーの登録メール要求へ確認コードを送り直す
     *
     * @param Request $request HTTP リクエスト
     */
    public function store(Request $request): JsonResponse
    {
        $result = $this->resend->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
            $request->ip(),
        );
        $challenge = $result->challenge;
        if ($result->outcome === AdminLoginOutcome::AdditionalAuthRequired && $challenge !== null) {
            return response()->json(
                AdminLoginChallengeResource::make($challenge)->resolve(),
            )->header('Cache-Control', 'no-store');
        }

        [$message, $status, $errorCode] = match ($result->outcome) {
            AdminLoginOutcome::ResendTooSoon => [__('admin.errors.admin_login_resend_too_soon'), 429, 'resendTooSoon'],
            AdminLoginOutcome::TooManyAttempts => [__('admin.errors.too_many_login_attempts'), 429, 'tooManyAttempts'],
            AdminLoginOutcome::ResendUnavailable => [
                __('admin.errors.admin_login_resend_unavailable'),
                403,
                'resendUnavailable',
            ],
            AdminLoginOutcome::Ineligible => [__('admin.errors.admin_login_ineligible'), 403, 'adminLoginIneligible'],
            default => [__('admin.errors.admin_login_challenge_missing'), 401, 'challengeNotFound'],
        };

        return response()->json([
            'message' => $message,
            'errorCode' => $errorCode,
        ], $status)->header('Cache-Control', 'no-store');
    }

    /**
     * @param Request $request HTTP リクエスト
     */
    private function sessionChallengeId(Request $request): ?int
    {
        $challengeId = $request->session()->get(AdminLoginChallengeState::SESSION_KEY);
        if (is_int($challengeId)) {
            return $challengeId;
        }
        if (is_string($challengeId) && ctype_digit($challengeId)) {
            return (int) $challengeId;
        }

        return null;
    }
}
