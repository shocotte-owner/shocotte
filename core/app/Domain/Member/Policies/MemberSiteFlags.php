<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Domain\Member\Services\MemberMaintenanceMessageTranslatableService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberWithdrawalEmailSettingKey;

/**
 * 会員機能の ON/OFF フラグ（settings キー member_*）
 */
final readonly class MemberSiteFlags
{
    /**
     * @param  SettingReadService                          $settingRead 設定読取
     * @param  MemberMaintenanceMessageTranslatableService $maintenance メンテナンス文言解決
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberMaintenanceMessageTranslatableService $maintenance,
    ) {}

    /**
     * 会員機能全体が有効か
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    public function isEnabled(?SettingSnapshot $snapshot = null): bool
    {
        return $this->flag('member_enabled', '1', $snapshot);
    }

    /**
     * 会員登録が有効か
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    public function isRegistrationEnabled(?SettingSnapshot $snapshot = null): bool
    {
        return $this->flag('member_registration_enabled', '1', $snapshot);
    }

    /**
     * 会員ログインが有効か
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    public function isLoginEnabled(?SettingSnapshot $snapshot = null): bool
    {
        return $this->flag('member_login_enabled', '1', $snapshot);
    }

    /**
     * 退会完了メールを送るか（会員機能 OFF 時は常に false）
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    public function isWithdrawalEmailEnabled(?SettingSnapshot $snapshot = null): bool
    {
        if (! $this->isEnabled($snapshot)) {
            return false;
        }

        return $this->flag(
            MemberWithdrawalEmailSettingKey::Enabled->value,
            '1',
            $snapshot,
        );
    }

    /**
     * 会員機能だけがメンテナンス中か
     *
     * 案内文の有無では判定しない。会員機能 OFF のときは false。
     *
     * @param SettingSnapshot|null $snapshot 設定 snapshot
     */
    public function isMaintenanceEnabled(?SettingSnapshot $snapshot = null): bool
    {
        if (! $this->isEnabled($snapshot)) {
            return false;
        }

        return $this->flag(
            MemberMaintenanceMessageTranslatableService::ENABLED_KEY,
            '1',
            $snapshot,
        );
    }

    /**
     * 会員機能メンテナンス中に返す案内（スイッチ OFF なら null）
     *
     * @param string|null          $visitorLocale 訪問者 locale（省略時は主言語）
     * @param SettingSnapshot|null $snapshot      設定 snapshot
     */
    public function maintenanceMessage(
        ?string $visitorLocale = null,
        ?SettingSnapshot $snapshot = null,
    ): ?string {
        if (! $this->isMaintenanceEnabled($snapshot)) {
            return null;
        }

        $raw = $this->setting(
            MemberMaintenanceMessageTranslatableService::SETTING_KEY,
            '',
            $snapshot,
        );
        $message = $visitorLocale !== null
            ? $this->maintenance->resolveStoredText($raw, $visitorLocale)
            : $this->maintenance->resolvePrimaryStoredText($raw);

        if (trim($message) === '') {
            return __('public.errors.member_maintenance');
        }

        return trim($message);
    }

    /**
     * 設定キーが有効値か
     *
     * @param  string               $key          設定キー.
     * @param  string               $enabledValue 有効とみなす値.
     * @param  SettingSnapshot|null $snapshot     設定snapshot
     */
    private function flag(
        string $key,
        string $enabledValue,
        ?SettingSnapshot $snapshot = null,
    ): bool {
        return $this->setting($key, $enabledValue, $snapshot) === $enabledValue;
    }

    /**
     * 設定値を読取境界から取得する
     *
     * @param string               $key      設定キー
     * @param string|null          $default  既定値
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    private function setting(
        string $key,
        ?string $default = null,
        ?SettingSnapshot $snapshot = null,
    ): ?string {
        if ($snapshot !== null) {
            return $snapshot->get($key, $default);
        }

        return $this->settingRead->value($key, $default);
    }
}
