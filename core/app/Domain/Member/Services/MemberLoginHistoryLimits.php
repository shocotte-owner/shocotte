<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Policies\MemberSiteFlags;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberLoginHistorySettingKey;

/**
 * 会員ログイン履歴の DB 保持方針と、マイページ表示件数
 *
 * 記録自体は {@see MemberLoginHistoryRecorder} が会員である限り常に行う。
 * 表示フラグは一覧 API・公開サイトの出し分けのみに使う
 */
final readonly class MemberLoginHistoryLimits
{
    /** 管理画面・正規化で許す既定の保持件数・表示件数 */
    private const int DEFAULT_MAX_ENTRIES = 10;

    /** 安全上限（これ以上は保存値を頭打ち） */
    private const int ABSOLUTE_MAX_ENTRIES = 100;

    /**
     * @param  SettingReadService $settingRead 設定読取
     * @param  MemberSiteFlags    $siteFlags   会員機能フラグ
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberSiteFlags $siteFlags,
    ) {}

    /**
     * 管理画面・正規化で許す件数の絶対上限
     */
    public static function absoluteMaxEntries(): int
    {
        return self::ABSOLUTE_MAX_ENTRIES;
    }

    /**
     * 公開サイトのマイページでログイン履歴を出すか
     *
     * 会員機能 OFF のときは false。記録の有無とは独立
     */
    public function isVisibleOnPublicSite(): bool
    {
        if (! $this->siteFlags->isEnabled()) {
            return false;
        }

        return $this->setting(
            MemberLoginHistorySettingKey::Enabled->value,
            MemberLoginHistorySettingKey::Enabled->configuredDefault() ?? '0',
        ) === '1';
    }

    /**
     * 保持件数の上限で古い行を削除するか
     */
    public function isRetentionLimited(): bool
    {
        return $this->setting(
            MemberLoginHistorySettingKey::RetentionLimited->value,
            MemberLoginHistorySettingKey::RetentionLimited->configuredDefault() ?? '1',
        ) === '1';
    }

    /**
     * DB 保持の最大件数。無制限（削除しない）のときは null
     */
    public function resolvedRetentionMax(): ?int
    {
        if (! $this->isRetentionLimited()) {
            return null;
        }

        return self::clampCount(
            $this->setting(
                MemberLoginHistorySettingKey::MaxEntries->value,
                (string) self::DEFAULT_MAX_ENTRIES,
            ),
        );
    }

    /**
     * マイページ API が返す最大件数（1〜{@see self::ABSOLUTE_MAX_ENTRIES}）
     */
    public function resolvedDisplayMax(): int
    {
        return self::clampCount(
            $this->setting(
                MemberLoginHistorySettingKey::DisplayMax->value,
                (string) self::DEFAULT_MAX_ENTRIES,
            ),
        );
    }

    /**
     * 管理画面保存時の設定検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot|null $snapshot 検証基準の設定snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(
        array $settings,
        ?SettingSnapshot $snapshot = null,
    ): array {
        return array_merge(
            self::validateFlagSettings($settings),
            $this->validateCountSettings($settings, $snapshot),
        );
    }

    /**
     * ON/OFF 系キーの検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    private static function validateFlagSettings(array $settings): array
    {
        $errors = [];
        foreach ([
            MemberLoginHistorySettingKey::Enabled,
            MemberLoginHistorySettingKey::RetentionLimited,
        ] as $flag) {
            $key = $flag->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }
            $value = (string) $settings[$key];
            if ($value !== '0' && $value !== '1') {
                $errors[$key] = [__('admin.member_login_history.admin_flag_invalid')];
            }
        }

        return $errors;
    }

    /**
     * 件数キーの検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot|null $snapshot 検証基準の設定snapshot
     * @return array<string, list<string>>
     */
    private function validateCountSettings(
        array $settings,
        ?SettingSnapshot $snapshot = null,
    ): array {
        $errors = [];
        $retentionLimited = array_key_exists(MemberLoginHistorySettingKey::RetentionLimited->value, $settings)
            ? (string) $settings[MemberLoginHistorySettingKey::RetentionLimited->value] === '1'
            : $this->retentionLimitedFrom($snapshot);

        $maxKey = MemberLoginHistorySettingKey::MaxEntries->value;
        if ($retentionLimited && array_key_exists($maxKey, $settings)) {
            $countError = self::countValidationError((string) $settings[$maxKey]);
            if ($countError !== null) {
                $errors[$maxKey] = [$countError];
            }
        }

        $displayKey = MemberLoginHistorySettingKey::DisplayMax->value;
        if (array_key_exists($displayKey, $settings)) {
            $countError = self::countValidationError((string) $settings[$displayKey]);
            if ($countError !== null) {
                $errors[$displayKey] = [$countError];
            }
        }

        return $errors;
    }

    /**
     * snapshotがあれば同一読取結果から保持制限を判定する
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    private function retentionLimitedFrom(?SettingSnapshot $snapshot): bool
    {
        if ($snapshot === null) {
            return $this->isRetentionLimited();
        }

        return $snapshot->get(
            MemberLoginHistorySettingKey::RetentionLimited->value,
            MemberLoginHistorySettingKey::RetentionLimited->configuredDefault() ?? '1',
        ) === '1';
    }

    /**
     * 件数文字列を 1〜ABSOLUTE にクランプする
     *
     * @param  string|null $raw 設定値
     */
    private static function clampCount(?string $raw): int
    {
        $n = (int) ($raw ?? (string) self::DEFAULT_MAX_ENTRIES);
        if ($n < 1) {
            return self::DEFAULT_MAX_ENTRIES;
        }

        return min(self::ABSOLUTE_MAX_ENTRIES, $n);
    }

    /**
     * 件数入力のバリデーションエラー文言。問題なければ null
     *
     * @param  string $raw 入力値
     */
    private static function countValidationError(string $raw): ?string
    {
        $trimmed = trim($raw);
        if ($trimmed === '' || ! ctype_digit($trimmed)) {
            return __('admin.member_login_history.max_entries_invalid');
        }

        $n = (int) $trimmed;
        if ($n < 1 || $n > self::ABSOLUTE_MAX_ENTRIES) {
            return __('admin.member_login_history.max_entries_range');
        }

        return null;
    }

    /**
     * 設定値を読取境界から取得する
     *
     * @param string      $key     設定キー
     * @param string|null $default 既定値
     */
    private function setting(string $key, ?string $default = null): ?string
    {
        return $this->settingRead->value($key, $default);
    }
}
