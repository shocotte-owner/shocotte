<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

use Illuminate\Support\Carbon;

/**
 * パスワード確認後、まだ guard を認証していない管理ログイン要求
 */
final readonly class AdminLoginChallengeState
{
    /** セッションへ置く要求 ID のキー。コードやパスワードは置かない */
    public const string SESSION_KEY = 'admin.auth_challenge_id';

    /** 最終段階まで保持する remember。パスワードは置かない */
    public const string REMEMBER_KEY = 'admin.login_remember';

    public const string STATUS_CHALLENGE = 'challengeRequired';

    public const string STATUS_ENROLLMENT = 'enrollmentRequired';

    /** 登録メールのコード確認 */
    public const string NEXT_VERIFY_EMAIL = 'verifyEmail';

    /** メール確認後の TOTP 登録開始 */
    public const string NEXT_START_ENROLLMENT = 'startEnrollment';

    /** 秘密鍵を用意したあとの TOTP コード確認 */
    public const string NEXT_CONFIRM_ENROLLMENT = 'confirmEnrollment';

    /** リカバリーコードを表示したあとの保存確認 */
    public const string NEXT_ACKNOWLEDGE_ENROLLMENT = 'acknowledgeEnrollment';

    /** 登録済みの追加認証コード確認 */
    public const string NEXT_VERIFY_CODE = 'verifyCode';

    /**
     * @param  integer                           $id                要求 ID
     * @param  string                            $status            未完了の状態。challengeRequired または enrollmentRequired
     * @param  string                            $method            認証方式。totp または email
     * @param  Carbon                            $expiresAt         要求の期限
     * @param  Carbon|null                       $resendAvailableAt 再送可能時刻。未送信なら null
     * @param  string|null                       $maskedDestination マスクした送信先。送信しない方式では null
     * @param  string                            $next              サーバーが決める次の操作
     * @param  AdminLoginEnrollmentMaterial|null $material          一度だけ返す登録情報。再取得では null
     */
    public function __construct(
        public int $id,
        public string $status,
        public string $method,
        public Carbon $expiresAt,
        public ?Carbon $resendAvailableAt,
        public ?string $maskedDestination,
        public string $next,
        public ?AdminLoginEnrollmentMaterial $material = null,
    ) {}
}
