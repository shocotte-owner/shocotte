<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Domain\Authorization\Services\AdminAuthenticationInvalidator;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * ユーザー無効化（PII マスク + Soft Delete）
 */
class UserDeletionService
{
    /** マスク後の表示名 */
    public const string MASKED_NAME = 'deleted user';

    /**
     * @param AdminAuthenticationInvalidator $authentication 旧認証の失効
     */
    public function __construct(private readonly AdminAuthenticationInvalidator $authentication) {}

    /**
     * 個人情報を匿名化し、アカウントを soft delete する
     *
     * Activity 記録は呼び出し元でマスク前に行うこと
     *
     * @param  User $user 無効化対象.
     */
    public function deactivate(User $user): void
    {
        $originalEmail = $user->email;

        $user = $this->authentication->invalidate($user, true);

        if ($originalEmail !== '') {
            DB::table('password_reset_tokens')
                ->where('email', $originalEmail)
                ->delete();
        }

        $user->forceFill([
            'name' => self::MASKED_NAME,
            'email' => $this->maskedEmail($user),
            'password' => Hash::make(Str::random(64)),
            'remember_token' => null,
            'email_verified_at' => null,
        ])->save();

        $user->delete();
    }

    /**
     * 再登録可能な一意ダミー email
     *
     * @param  User $user マスク対象.
     */
    private function maskedEmail(User $user): string
    {
        return 'deleted.'.$user->id.'@shocotte.invalid';
    }
}
