<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminSingleSessionService;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Policies\AdminTwoFactorSettingsPolicy;
use App\Models\AdminAuthChallenge;
use App\Models\User;

/**
 * 認証設定の変更判定、証明の確認、確定後の失効
 */
final readonly class AdminTwoFactorSettingsChangeService
{
    /**
     * @param  AdminTwoFactorSettingsProof          $proofs      再認証と変更先確認
     * @param  AdminTwoFactorSettingsVersionService $versions    設定版
     * @param  AdminSingleSessionService            $sessions    有効キー
     * @param  AdminTwoFactorRequirement            $requirement 確定後の条件
     * @param  ActivityLogWriteService              $activityLog 操作履歴
     * @param AdminTwoFactorSettingsPreparation    $preparation 確認済み準備情報
     * @param AdminTwoFactorSettingsPolicy         $policy      設定変更の権限
     */
    public function __construct(
        private AdminTwoFactorSettingsProof $proofs,
        private AdminTwoFactorSettingsVersionService $versions,
        private AdminSingleSessionService $sessions,
        private AdminTwoFactorRequirement $requirement,
        private ActivityLogWriteService $activityLog,
        private AdminTwoFactorSettingsPreparation $preparation,
        private AdminTwoFactorSettingsPolicy $policy,
    ) {}

    /**
     * 有効フラグか方式が、保存前と違うか
     *
     * @param  SettingSnapshot      $before   保存前
     * @param  array<string, mixed> $incoming 正規化済みの入力
     */
    public function differs(SettingSnapshot $before, array $incoming): bool
    {
        return $this->next($before, $incoming, AdminTwoFactorSettingKey::Enabled)
            !== $this->stored($before, AdminTwoFactorSettingKey::Enabled)
            || $this->next($before, $incoming, AdminTwoFactorSettingKey::Method)
            !== $this->stored($before, AdminTwoFactorSettingKey::Method);
    }

    /**
     * 値が変わる保存に、再認証と必要な変更先確認があるか
     *
     * @param  User                 $actor    操作者
     * @param  SettingSnapshot      $before   保存前
     * @param  array<string, mixed> $incoming 正規化済みの入力
     *
     * @throws InvalidSettings 証明が足りない場合
     */
    public function assertProven(User $actor, SettingSnapshot $before, array $incoming): void
    {
        $this->policy->assertAllowed($actor);
        $version = $this->versions->current();
        if (! $this->proofs->passwordFresh($actor, $version) || ! $this->proofs->additionalFresh($actor, $version)) {
            throw new InvalidSettings([
                AdminTwoFactorSettingKey::Enabled->value => [
                    __('admin.settings_validation.admin_two_factor_reauth_required'),
                ],
            ]);
        }

        $method = $this->next($before, $incoming, AdminTwoFactorSettingKey::Method);
        if ($this->needsDestination($before, $incoming) && (! $this->proofs->destinationFresh($actor, $version, $method)
            || ! $this->preparation->ready($actor, $method))) {
            throw new InvalidSettings([
                AdminTwoFactorSettingKey::Method->value => [
                    __('admin.settings_validation.admin_two_factor_destination_required'),
                ],
            ]);
        }
    }

    /**
     * 設定版を進め、未完了要求を失効し、操作者以外のセッションキーを捨てる
     *
     * @param  User                 $actor    操作者
     * @param  SettingSnapshot      $before   保存前
     * @param  array<string, mixed> $incoming 正規化済みの入力
     * @param  string|null          $clientIp 操作者の IP
     * @return array{key: string, enabled: string, version: int}
     */
    public function commit(User $actor, SettingSnapshot $before, array $incoming, ?string $clientIp): array
    {
        $enabled = $this->next($before, $incoming, AdminTwoFactorSettingKey::Enabled);
        $method = $this->next($before, $incoming, AdminTwoFactorSettingKey::Method);
        if ($this->needsDestination($before, $incoming)) {
            $this->preparation->persist($actor, $method);
        }
        $version = $this->versions->increment();
        AdminAuthChallenge::query()->whereNull('consumed_at')->update(['consumed_at' => now()]);
        $key = $this->sessions->issueKey($actor);
        if ($enabled === '1') {
            $actor->forceFill([
                'admin_session_auth_context' => $this->requirement->expectedCondition($actor)->value,
            ])->save();
        }

        $this->activityLog->log(
            'admin.two_factor.settings_changed',
            $actor,
            ['enabled' => $enabled, 'method' => $method],
            $actor->id,
            $clientIp,
        );

        return ['key' => $key, 'enabled' => $enabled, 'version' => $version];
    }

    /**
     * 確定後の操作者セッションへ新しい有効キーと証明を載せる
     *
     * @param  User                                              $actor  操作者
     * @param  array{key: string, enabled: string, version: int} $issued 確定結果
     */
    public function applySession(User $actor, array $issued): void
    {
        if (! session()->isStarted()) {
            return;
        }

        session()->put('admin.session_key', $issued['key']);
        $this->preparation->clear();
        if ($issued['enabled'] !== '1') {
            session()->forget(AdminSessionAuthProof::SESSION_KEY);

            return;
        }

        $proof = new AdminSessionAuthProof(
            $actor->id,
            $actor->admin_auth_version,
            $issued['version'],
            $this->requirement->expectedCondition($actor),
            now(),
        );
        session()->put(AdminSessionAuthProof::SESSION_KEY, $proof->toSession());
    }

    /**
     * 保存後に使われる値
     *
     * @param  SettingSnapshot          $before   保存前
     * @param  array<string, mixed>     $incoming 正規化済みの入力
     * @param  AdminTwoFactorSettingKey $key      対象キー
     */
    private function next(SettingSnapshot $before, array $incoming, AdminTwoFactorSettingKey $key): string
    {
        if (array_key_exists($key->value, $incoming) && is_string($incoming[$key->value])) {
            return $incoming[$key->value];
        }

        return $this->stored($before, $key);
    }

    /**
     * 保存前の値。行が無ければ定義の既定
     *
     * @param  SettingSnapshot          $before 保存前
     * @param  AdminTwoFactorSettingKey $key    対象キー
     */
    private function stored(SettingSnapshot $before, AdminTwoFactorSettingKey $key): string
    {
        $stored = $before->get($key->value);
        if (is_string($stored) && $stored !== '') {
            return $stored;
        }

        return $key === AdminTwoFactorSettingKey::Enabled ? '0' : AdminTwoFactorMethod::Totp->value;
    }

    /**
     * ON にするときと、ON のまま方式を変えるときは変更先確認が要る
     *
     * @param  SettingSnapshot      $before   保存前
     * @param  array<string, mixed> $incoming 正規化済みの入力
     */
    private function needsDestination(SettingSnapshot $before, array $incoming): bool
    {
        $enabled = $this->next($before, $incoming, AdminTwoFactorSettingKey::Enabled);
        if ($enabled !== '1') {
            return false;
        }

        return $this->stored($before, AdminTwoFactorSettingKey::Enabled) !== '1'
            || $this->next($before, $incoming, AdminTwoFactorSettingKey::Method)
                !== $this->stored($before, AdminTwoFactorSettingKey::Method);
    }
}
