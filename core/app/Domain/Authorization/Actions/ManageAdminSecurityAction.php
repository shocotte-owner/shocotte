<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSecurityOperation;
use App\Domain\Authorization\Services\AdminSecurityCredentials;
use App\Domain\Authorization\Services\AdminSecurityEmail;
use App\Domain\Authorization\Services\AdminSecurityEnrollment;
use App\Domain\Authorization\Services\AdminSecurityLimiter;
use App\Domain\Authorization\Services\AdminSecurityNotifier;
use App\Domain\Authorization\Services\AdminSecurityReauthentication;
use App\Domain\Authorization\Services\AdminSecurityService;
use Illuminate\Support\Facades\DB;

/** 認証済み本人のセキュリティ操作を transaction 内で実行する */
final readonly class ManageAdminSecurityAction
{
    /**
     * @param AdminSecurityService          $security    本人と現在の条件
     * @param AdminSecurityReauthentication $reauth      再認証
     * @param AdminSecurityEnrollment       $enrollment  TOTP 登録
     * @param AdminSecurityEmail            $email       メール受信確認
     * @param AdminSecurityCredentials      $credentials コード再発行
     * @param AdminSecurityLimiter          $limiter     試行制限
     * @param AdminSecurityNotifier         $notifier    本人通知
     */
    public function __construct(private AdminSecurityService $security, private AdminSecurityReauthentication $reauth, private AdminSecurityEnrollment $enrollment, private AdminSecurityEmail $email, private AdminSecurityCredentials $credentials, private AdminSecurityLimiter $limiter, private AdminSecurityNotifier $notifier) {}

    /**
     * @param integer                $actorId   認証済み本人 ID
     * @param AdminSecurityOperation $operation ルートが指定する操作
     * @param array<string, mixed>   $input     検証済み入力
     * @param string|null            $clientIp  接続元
     * @return array<string, mixed>
     */
    public function execute(int $actorId, AdminSecurityOperation $operation, array $input, ?string $clientIp): array
    {
        $result = DB::transaction(function () use ($actorId, $operation, $input, $clientIp): array {
            $actor = $this->security->actor($actorId);
            if ($operation === AdminSecurityOperation::State) {
                return $this->security->state($actor);
            }
            if (! $this->limiter->allow($actor, $clientIp, $operation === AdminSecurityOperation::Reauthenticate)) {
                return ['status' => 'tooManyAttempts'];
            }
            if ($operation !== AdminSecurityOperation::Reauthenticate && $this->security->proof($actor) === null) {
                return ['status' => 'reauthRequired'];
            }
            if (! $this->security->allows($operation)) {
                return ['status' => 'ineligible'];
            }
            $code = is_string($input['code'] ?? null) ? $input['code'] : '';

            return match ($operation) {
                AdminSecurityOperation::Reauthenticate => $this->reauth->execute($actor, (string) ($input['password'] ?? ''), $code, $clientIp),
                AdminSecurityOperation::EnrollmentStart => $this->enrollment->start($actor),
                AdminSecurityOperation::EnrollmentConfirm => $this->enrollment->confirm($actor, $code, $clientIp),
                AdminSecurityOperation::EnrollmentAcknowledge => $this->enrollment->acknowledge($actor, $clientIp),
                AdminSecurityOperation::EmailSend => $this->email->send($actor, AdminAuthChallengeType::SecurityEmail, 'admin.security.email'),
                AdminSecurityOperation::EmailConfirm => $this->email->confirm($actor, $code, $clientIp),
                AdminSecurityOperation::Regenerate => $this->credentials->regenerate($actor, $clientIp),
            };
        });
        if (is_string($result['notice'] ?? null)) {
            $this->notifier->send($this->security->actor($actorId), $result['notice'], $clientIp);
        }

        return $result;
    }
}
