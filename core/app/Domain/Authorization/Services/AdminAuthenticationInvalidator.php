<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\McpOAuth\Services\McpOAuthGrantService;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** 資格変更・削除・他者リセットに伴う認証手段の共通失効 */
final readonly class AdminAuthenticationInvalidator
{
    /**
     * @param McpOAuthGrantService $grants OAuth grant と token の失効
     */
    public function __construct(private McpOAuthGrantService $grants) {}

    /**
     * transaction 内で本人行をロックして、旧認証世代と全セッション・トークンを失効する
     *
     * @param User    $user         対象
     * @param boolean $eraseFactors 登録済みの鍵と本人用コードも消すか
     */
    public function invalidate(User $user, bool $eraseFactors = false): User
    {
        return DB::transaction(function () use ($user, $eraseFactors): User {
            $user = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $user->forceFill([
                'admin_auth_version' => $user->admin_auth_version + 1,
                'admin_session_key' => bin2hex(random_bytes(16)),
                'admin_session_auth_context' => null,
                'remember_token' => null,
            ])->save();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->tokens()->delete();
            $this->grants->revokeForUser($user->id);
            AdminAuthChallenge::query()->where('user_id', $user->id)->whereNull('consumed_at')->update([
                'consumed_at' => now(), 'pending_secret' => null, 'code_hmac' => null, 'recovery_code_hash' => null,
            ]);
            if ($eraseFactors) {
                AdminTwoFactorCredential::query()->where('user_id', $user->id)->delete();
                AdminTwoFactorRecoveryCode::query()->where('user_id', $user->id)->delete();
            }

            return $user;
        });
    }
}
