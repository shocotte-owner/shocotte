<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Setting\Policies\AdminTwoFactorSettingsPolicy;
use App\Domain\Setting\Services\AdminTwoFactorSettingsConfirmGate;
use App\Domain\Setting\Services\AdminTwoFactorSettingsEmailDestination;
use App\Domain\Setting\Services\AdminTwoFactorSettingsPreparation;
use App\Domain\Setting\Services\AdminTwoFactorSettingsReauthService;
use App\Domain\Setting\Services\AdminTwoFactorSettingsTotpDestination;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * 認証設定を保存する前の再認証と変更先確認
 */
final readonly class ConfirmAdminTwoFactorSettingsAction
{
    /**
     * @param  AdminTwoFactorSettingsReauthService    $reauth      現在の確認
     * @param  AdminTwoFactorSettingsConfirmGate      $gate        再認証と IP 制限
     * @param  AdminTwoFactorSettingsEmailDestination $email       メールの変更先
     * @param  AdminTwoFactorSettingsTotpDestination  $totp        認証アプリの変更先
     * @param AdminTwoFactorSettingsPreparation      $preparation 準備情報
     * @param AdminTwoFactorSettingsPolicy           $policy      設定変更の権限
     */
    public function __construct(
        private AdminTwoFactorSettingsReauthService $reauth,
        private AdminTwoFactorSettingsConfirmGate $gate,
        private AdminTwoFactorSettingsEmailDestination $email,
        private AdminTwoFactorSettingsTotpDestination $totp,
        private AdminTwoFactorSettingsPreparation $preparation,
        private AdminTwoFactorSettingsPolicy $policy,
    ) {}

    /**
     * 現在のパスワードと、必要な追加認証を確認する
     *
     * @param  User        $actor    操作者
     * @param  string      $password 現在のパスワード
     * @param  string|null $code     現在の確認コード
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>
     */
    public function reauthenticate(User $actor, string $password, ?string $code, ?string $clientIp): array
    {
        $this->policy->assertAllowed($actor);

        return $this->reauth->execute($actor, $password, $code, $clientIp);
    }

    /**
     * 変更先の確認を始める
     *
     * @param  User        $actor    操作者
     * @param  string      $method   TOTP またはメール
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>
     */
    public function start(User $actor, string $method, ?string $clientIp): array
    {
        $blocked = $this->blocked($actor, $clientIp);
        if ($blocked !== null) {
            return $blocked;
        }

        return DB::transaction(fn (): array => match ($method) {
            AdminTwoFactorMethod::Email->value => $this->email->start($actor),
            AdminTwoFactorMethod::Totp->value => $this->totp->start($actor),
            default => ['status' => 'ineligible'],
        });
    }

    /**
     * 変更先のコードを確認する
     *
     * @param  User        $actor    操作者
     * @param  string      $code     確認コード
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>
     */
    public function confirm(User $actor, string $code, ?string $clientIp): array
    {
        $blocked = $this->blocked($actor, $clientIp);
        if ($blocked !== null) {
            return $blocked;
        }

        return DB::transaction(fn (): array => match (session(AdminTwoFactorSettingsPreparation::METHOD_KEY)) {
            AdminTwoFactorMethod::Email->value => $this->email->confirm($actor, $code),
            AdminTwoFactorMethod::Totp->value => $this->totp->confirm($actor, $code),
            default => ['status' => 'ineligible'],
        });
    }

    /**
     * リカバリーコードを保存したことを記録する
     *
     * @param  User        $actor    操作者
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>
     */
    public function acknowledge(User $actor, ?string $clientIp): array
    {
        $blocked = $this->blocked($actor, $clientIp);
        if ($blocked !== null) {
            return $blocked;
        }

        return DB::transaction(fn (): array => $this->preparation->acknowledge($actor));
    }

    /**
     * 再認証が足りない、または試行が多すぎるとき
     *
     * @param  User        $actor    操作者
     * @param  string|null $clientIp クライアント IP
     * @return array<string, mixed>|null
     */
    private function blocked(User $actor, ?string $clientIp): ?array
    {
        $this->policy->assertAllowed($actor);
        $status = $this->gate->blocked($actor, $clientIp);

        return $status === null ? null : ['status' => $status];
    }
}
