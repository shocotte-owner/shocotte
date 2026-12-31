<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Authorization\Actions\AdminLoginAction;
use App\Domain\Authorization\Actions\CancelAdminLoginChallengeAction;
use App\Domain\Authorization\Actions\RecoverAdminLoginAction;
use App\Domain\Authorization\Actions\ShowAdminLoginChallengeAction;
use App\Domain\Authorization\Actions\VerifyAdminLoginChallengeAction;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Http\Requests\AdminLoginChallengeVerifyRequest;
use App\Http\Requests\AdminLoginRecoveryRequest;
use App\Http\Requests\AdminLoginRequest;
use App\Http\Resources\AdminLoginChallengeResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理画面（バックエンド）ログイン
 *
 * 会員ログイン（/api/member/login）とは別系統。バックエンドに入れないロール（カスタマー）は
 * 資格情報が正しくてもログインさせない。会員セッションが残っている状態での管理ログインも拒否する
 */
readonly class AdminLoginController
{
    /**
     * @param AdminLoginAction                $adminLogin      管理ログイン
     * @param ShowAdminLoginChallengeAction   $showChallenge   未完了要求の取得
     * @param CancelAdminLoginChallengeAction $cancelChallenge 未完了要求の破棄
     * @param VerifyAdminLoginChallengeAction $verifyChallenge コード検証
     * @param RecoverAdminLoginAction         $recoverLogin    復旧コードの消費
     */
    public function __construct(
        private AdminLoginAction $adminLogin,
        private ShowAdminLoginChallengeAction $showChallenge,
        private CancelAdminLoginChallengeAction $cancelChallenge,
        private VerifyAdminLoginChallengeAction $verifyChallenge,
        private RecoverAdminLoginAction $recoverLogin,
    ) {}

    /**
     * 管理ログイン。会員セッション中は 409、バックエンド不可ロールは 403 で弾き、
     * 成功時はユーザーと ability を返す
     *
     * @param  AdminLoginRequest $request HTTP リクエスト
     */
    public function store(AdminLoginRequest $request): JsonResponse
    {
        $credentials = [
            'email' => $request->validated('email'),
            'password' => $request->validated('password'),
        ];

        $currentUser = $request->user();
        $sessionKey = $request->session()->get('admin.session_key');
        $result = $this->adminLogin->execute(
            $credentials,
            $request->boolean('remember'),
            $currentUser instanceof User ? $currentUser : null,
            is_string($sessionKey) && $sessionKey !== '' ? $sessionKey : null,
            $request->ip(),
            null,
            $request->session()->getId(),
        );

        return match ($result->outcome) {
            AdminLoginOutcome::MemberSessionConflict => $this->messageResponse(
                __('admin.errors.member_session_blocks_admin'),
                409,
                'memberSessionConflict',
            ),
            AdminLoginOutcome::AlreadyLoggedIn => $this->messageResponse(
                __('admin.ui.auth.alreadyLoggedIn'),
                409,
                'alreadyLoggedIn',
            ),
            AdminLoginOutcome::InvalidCredentials => $this->messageResponse(
                __('admin.errors.invalid_credentials'),
                422,
                'invalidCredentials',
                null,
                ['email' => [__('admin.errors.invalid_credentials')]],
            ),
            AdminLoginOutcome::TooManyAttempts => $this->messageResponse(
                __('admin.errors.too_many_login_attempts'),
                429,
                'tooManyAttempts',
            ),
            AdminLoginOutcome::LoginDisabled => $this->messageResponse(
                __('admin.ui.auth.loginDisabled'),
                403,
                'loginDisabled',
                $request,
            ),
            AdminLoginOutcome::BackendAccessDenied => $this->messageResponse(
                __('admin.errors.backend_access_denied'),
                403,
                'backendAccessDenied',
                $request,
            ),
            AdminLoginOutcome::AdditionalAuthRequired => $this->challengeResponse($request, $result),
            AdminLoginOutcome::Success => $this->successResponse($request, $result),
            AdminLoginOutcome::ResendTooSoon => $this->messageResponse(
                __('admin.errors.admin_login_resend_too_soon'),
                429,
                'resendTooSoon',
            ),
            AdminLoginOutcome::ResendUnavailable => $this->messageResponse(
                __('admin.errors.admin_login_resend_unavailable'),
                403,
                'resendUnavailable',
            ),
            AdminLoginOutcome::ChallengeNotFound => $this->messageResponse(
                __('admin.errors.admin_login_challenge_missing'),
                401,
                'challengeNotFound',
            ),
            AdminLoginOutcome::InvalidCode => $this->messageResponse(
                __('admin.errors.admin_login_code_invalid'),
                422,
                'invalidCode',
                null,
                ['code' => [__('admin.errors.admin_login_code_invalid')]],
            ),
            AdminLoginOutcome::Ineligible => $this->messageResponse(
                __('admin.errors.admin_login_ineligible'),
                403,
                'adminLoginIneligible',
            ),
        };
    }

    /**
     * 登録済み TOTP または本人用リカバリーコードを検証してログインを完了する
     *
     * @param  AdminLoginChallengeVerifyRequest $request HTTP リクエスト
     */
    public function verify(AdminLoginChallengeVerifyRequest $request): JsonResponse
    {
        $result = $this->verifyChallenge->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
            (string) $request->validated('code'),
            $request->ip(),
        );

        return $this->verificationResponse($request, $result);
    }

    /**
     * @param AdminLoginRecoveryRequest $request 復旧コード
     */
    public function recover(AdminLoginRecoveryRequest $request): JsonResponse
    {
        return $this->verificationResponse($request, $this->recoverLogin->execute($this->sessionChallengeId($request), $request->session()->getId(), (string) $request->validated('code'), $request->ip()));
    }

    /**
     * @param Request          $request HTTP リクエスト
     * @param AdminLoginResult $result  追加認証の結果
     */
    private function verificationResponse(Request $request, AdminLoginResult $result): JsonResponse
    {
        return match ($result->outcome) {
            AdminLoginOutcome::Success => $this->successResponse($request, $result),
            AdminLoginOutcome::AdditionalAuthRequired => $this->challengeResponse($request, $result),
            AdminLoginOutcome::ResendTooSoon => $this->messageResponse(
                __('admin.errors.admin_login_resend_too_soon'),
                429,
                'resendTooSoon',
            ),
            AdminLoginOutcome::ResendUnavailable => $this->messageResponse(
                __('admin.errors.admin_login_resend_unavailable'),
                403,
                'resendUnavailable',
            ),
            AdminLoginOutcome::ChallengeNotFound => $this->messageResponse(
                __('admin.errors.admin_login_challenge_missing'),
                401,
                'challengeNotFound',
            ),
            AdminLoginOutcome::InvalidCode => $this->messageResponse(
                __('admin.errors.admin_login_code_invalid'),
                422,
                'invalidCode',
                null,
                ['code' => [__('admin.errors.admin_login_code_invalid')]],
            ),
            AdminLoginOutcome::Ineligible => $this->messageResponse(
                __('admin.errors.admin_login_ineligible'),
                403,
                'adminLoginIneligible',
            ),
            AdminLoginOutcome::TooManyAttempts => $this->messageResponse(
                __('admin.errors.too_many_login_attempts'),
                429,
                'tooManyAttempts',
            ),
            AdminLoginOutcome::AlreadyLoggedIn => $this->messageResponse(
                __('admin.ui.auth.alreadyLoggedIn'),
                409,
                'alreadyLoggedIn',
            ),
            AdminLoginOutcome::MemberSessionConflict,
            AdminLoginOutcome::InvalidCredentials,
            AdminLoginOutcome::LoginDisabled,
            AdminLoginOutcome::BackendAccessDenied => $this->messageResponse(
                __('admin.errors.admin_login_ineligible'),
                403,
                'adminLoginIneligible',
            ),
        };
    }

    /**
     * 同じブラウザーの未完了要求を返す
     *
     * @param Request $request HTTP リクエスト
     */
    public function show(Request $request): JsonResponse
    {
        $state = $this->showChallenge->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
        );
        if ($state === null) {
            return $this->messageResponse(
                __('admin.errors.admin_login_challenge_missing'),
                401,
                'challengeNotFound',
            );
        }

        return response()->json(
            AdminLoginChallengeResource::make($state)->resolve(),
        )->header('Cache-Control', 'no-store');
    }

    /**
     * 未完了要求を破棄する
     *
     * @param Request $request HTTP リクエスト
     */
    public function destroy(Request $request): JsonResponse
    {
        $cancelled = $this->cancelChallenge->execute(
            $this->sessionChallengeId($request),
            $request->session()->getId(),
        );
        if (! $cancelled) {
            return $this->messageResponse(
                __('admin.errors.admin_login_challenge_missing'),
                401,
                'challengeNotFound',
            );
        }

        $request->session()->forget(AdminLoginChallengeState::SESSION_KEY);

        return response()->json(null, 204)->header('Cache-Control', 'no-store');
    }

    /**
     * 成功時はセッションを再生成してユーザーと ability を返す
     *
     * @param  Request          $request HTTP リクエスト
     * @param  AdminLoginResult $result  ログイン結果
     */
    private function successResponse(
        Request $request,
        AdminLoginResult $result,
    ): JsonResponse {
        $request->session()->forget(AdminLoginChallengeState::SESSION_KEY);
        $request->session()->forget(AdminLoginChallengeState::REMEMBER_KEY);
        $request->session()->regenerate();
        $request->session()->put('admin.session_login_at', now()->toIso8601String());
        if (is_string($result->sessionKey) && $result->sessionKey !== '') {
            $request->session()->put('admin.session_key', $result->sessionKey);
        }

        if ($result->proof instanceof AdminSessionAuthProof) {
            $request->session()->put(
                AdminSessionAuthProof::SESSION_KEY,
                $result->proof->toSession(),
            );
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
     * 未認証の要求をセッションへ結び付けて返す
     *
     * @param  Request          $request HTTP リクエスト
     * @param  AdminLoginResult $result  ログイン結果
     */
    private function challengeResponse(Request $request, AdminLoginResult $result): JsonResponse
    {
        $challenge = $result->challenge;
        if ($challenge === null) {
            abort(401);
        }

        $request->session()->regenerate();
        $this->adminLogin->bindChallengeSession($challenge->id, $request->session()->getId());
        $request->session()->put(AdminLoginChallengeState::SESSION_KEY, $challenge->id);
        if ($request instanceof AdminLoginRequest) {
            $request->session()->put(
                AdminLoginChallengeState::REMEMBER_KEY,
                $request->boolean('remember'),
            );
        }

        return response()->json(
            AdminLoginChallengeResource::make($challenge)->resolve(),
        )->header('Cache-Control', 'no-store');
    }

    /**
     * @param  string                           $message    表示文言
     * @param  integer                          $status     HTTP ステータス
     * @param  string                           $errorCode  機械判定用コード
     * @param  AdminLoginRequest|null           $invalidate 渡したときはセッションを破棄する
     * @param  array<string, list<string>>|null $errors     入力エラー
     */
    private function messageResponse(
        string $message,
        int $status,
        string $errorCode,
        ?AdminLoginRequest $invalidate = null,
        ?array $errors = null,
    ): JsonResponse {
        if ($invalidate !== null) {
            $invalidate->session()->invalidate();
            $invalidate->session()->regenerateToken();
        }

        $body = [
            'message' => $message,
            'errorCode' => $errorCode,
        ];
        if ($errors !== null) {
            $body['errors'] = $errors;
        }

        return response()->json($body, $status)->header('Cache-Control', 'no-store');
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
