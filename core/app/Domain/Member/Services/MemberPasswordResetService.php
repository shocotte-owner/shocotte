<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Member\Exceptions\InvalidMemberPasswordReset;
use App\Models\User;
use App\Notifications\MemberPasswordResetNotification;
use Illuminate\Auth\Passwords\PasswordBrokerManager;
use Illuminate\Contracts\Auth\CanResetPassword;
use Illuminate\Contracts\Auth\PasswordBroker;

/**
 * 会員パスワード再設定
 */
final readonly class MemberPasswordResetService
{
    /**
     * @param  MemberPasswordService             $password      パスワード永続化
     * @param  PasswordBrokerManager             $passwords     パスワードブローカー管理
     * @param  TransactionalMailTemplateResolver $mailTemplates メールテンプレート解決
     */
    public function __construct(
        private MemberPasswordService $password,
        private PasswordBrokerManager $passwords,
        private TransactionalMailTemplateResolver $mailTemplates,
    ) {}

    /**
     * 対象会員が存在する場合だけ再設定メールを送信する
     *
     * @param  string $email      メールアドレス
     * @param  string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     */
    public function sendResetLink(string $email, string $mailLocale): void
    {
        $normalized = self::normalizeEmail($email);
        $user = User::query()->where('email', $normalized)->first();
        if ($user === null || ! $user->isCustomer()) {
            return;
        }

        $this->passwords->broker()->sendResetLink(
            ['email' => $normalized],
            function (CanResetPassword $notifiable, string $token) use ($mailLocale): void {
                assert($notifiable instanceof User);
                $notifiable->notify(new MemberPasswordResetNotification(
                    $token,
                    $this->mailTemplates,
                    $mailLocale,
                ));
            },
        );
    }

    /**
     * 有効なトークンで会員パスワードを再設定する
     *
     * @param  string $email                メールアドレス
     * @param  string $token                再設定トークン
     * @param  string $plainPassword        新しい平文パスワード
     * @param  string $passwordConfirmation 確認用パスワード
     *
     * @throws InvalidMemberPasswordReset 対象会員またはトークンが無効な場合.
     */
    public function reset(
        string $email,
        string $token,
        string $plainPassword,
        string $passwordConfirmation,
    ): void {
        $normalized = self::normalizeEmail($email);
        $member = User::query()->where('email', $normalized)->first();
        if ($member === null || ! $member->isCustomer()) {
            throw new InvalidMemberPasswordReset;
        }

        $status = $this->passwords->broker()->reset(
            [
                'email' => $normalized,
                'password' => $plainPassword,
                'password_confirmation' => $passwordConfirmation,
                'token' => $token,
            ],
            function (User $user, string $password): void {
                $this->password->update($user, $password);
            },
        );

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw new InvalidMemberPasswordReset;
        }
    }

    /**
     * メールアドレスを検索用に正規化する
     *
     * @param  string $email メールアドレス
     */
    private static function normalizeEmail(string $email): string
    {
        return mb_strtolower(trim($email));
    }
}
