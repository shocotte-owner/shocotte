<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Authorization\Actions\AcknowledgeAdminTotpEnrollmentAction;
use App\Domain\Authorization\Actions\ConfirmAdminTotpEnrollmentAction;
use App\Domain\Authorization\Actions\StartAdminTotpEnrollmentAction;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Http\Requests\AdminLoginChallengeVerifyRequest;
use App\Http\Resources\AdminLoginChallengeResource;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理ログイン中の TOTP 初回登録
 */
readonly class AdminLoginEnrollmentController
{
    /**
     * @param StartAdminTotpEnrollmentAction       $start                 登録準備
     * @param ConfirmAdminTotpEnrollmentAction     $confirmEnrollment     コード確認
     * @param AcknowledgeAdminTotpEnrollmentAction $acknowledgeEnrollment 保存確認
     */
    public function __construct(
        private StartAdminTotpEnrollmentAction $start,
        private ConfirmAdminTotpEnrollmentAction $confirmEnrollment,
        private AcknowledgeAdminTotpEnrollmentAction $acknowledgeEnrollment,
    ) {}

    /**
     * メール確認済みの要求へ、ローカル QR と手入力用の鍵を用意する
     *
     * @param Request $request HTTP リクエスト
     */
    public function store(Request $request): JsonResponse
    {
        return $this->respond($this->start->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
            $request->ip(),
        ));
    }

    /**
     * 準備中の秘密鍵を確認し、リカバリーコードを一度だけ返す
     *
     * @param AdminLoginChallengeVerifyRequest $request HTTP リクエスト
     */
    public function confirm(AdminLoginChallengeVerifyRequest $request): JsonResponse
    {
        return $this->respond($this->confirmEnrollment->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
            $request->validated('code'),
            $request->ip(),
        ));
    }

    /**
     * リカバリーコードの保存確認後にログインを完成する
     *
     * @param Request $request HTTP リクエスト
     */
    public function acknowledge(Request $request): JsonResponse
    {
        $result = $this->acknowledgeEnrollment->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
            $request->ip(),
        );
        if ($result->outcome === AdminLoginOutcome::Success) {
            return $this->authenticated($request, $result);
        }

        return $this->respond($result);
    }

    /**
     * @param AdminLoginResult $result 登録操作の結果
     */
    private function respond(AdminLoginResult $result): JsonResponse
    {
        $challenge = $result->challenge;
        if ($result->outcome === AdminLoginOutcome::AdditionalAuthRequired && $challenge !== null) {
            return response()->json(
                AdminLoginChallengeResource::make($challenge)->resolve(),
            )->header('Cache-Control', 'no-store');
        }

        [$message, $status, $errorCode] = match ($result->outcome) {
            AdminLoginOutcome::TooManyAttempts => [__('admin.errors.too_many_login_attempts'), 429, 'tooManyAttempts'],
            AdminLoginOutcome::AlreadyLoggedIn => [__('admin.ui.auth.alreadyLoggedIn'), 409, 'alreadyLoggedIn'],
            AdminLoginOutcome::Ineligible => [__('admin.errors.admin_login_ineligible'), 403, 'adminLoginIneligible'],
            AdminLoginOutcome::InvalidCode => [__('admin.errors.admin_login_code_invalid'), 422, 'invalidCode'],
            default => [__('admin.errors.admin_login_challenge_missing'), 401, 'challengeNotFound'],
        };
        $body = [
            'message' => $message,
            'errorCode' => $errorCode,
        ];
        if ($result->outcome === AdminLoginOutcome::InvalidCode) {
            $body['errors'] = ['code' => [$message]];
        }

        return response()->json($body, $status)->header('Cache-Control', 'no-store');
    }

    /**
     * 保存確認の成功。remember は最終段階のログインでだけ発行する
     *
     * @param  Request          $request HTTP リクエスト
     * @param  AdminLoginResult $result  ログイン結果
     */
    private function authenticated(Request $request, AdminLoginResult $result): JsonResponse
    {
        $request->session()->forget(AdminLoginChallengeState::SESSION_KEY);
        $request->session()->forget(AdminLoginChallengeState::REMEMBER_KEY);
        $request->session()->regenerate();
        $request->session()->put('admin.session_login_at', now()->toIso8601String());
        if (is_string($result->sessionKey) && $result->sessionKey !== '') {
            $request->session()->put('admin.session_key', $result->sessionKey);
        }
        if ($result->proof instanceof AdminSessionAuthProof) {
            $request->session()->put(AdminSessionAuthProof::SESSION_KEY, $result->proof->toSession());
        }
        $authenticated = $result->authenticated;
        if ($authenticated === null) {
            abort(401);
        }

        return response()->json([
            'status' => 'authenticated',
            'user' => UserResource::make($authenticated->user)->resolve(),
            'abilities' => $authenticated->abilities,
        ])->header('Cache-Control', 'no-store');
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
