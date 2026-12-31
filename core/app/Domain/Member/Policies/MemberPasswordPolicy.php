<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Enums\MemberPasswordSettingKey;
use SensitiveParameter;

/**
 * 会員パスワード方針（MemberPasswordSettingKey + shocotte.member_password_policy から組み立て）
 */
final readonly class MemberPasswordPolicy
{
    /**
     * @param  integer $minLength     最小桁数.
     * @param  boolean $requireLetter 英字必須.
     * @param  boolean $requireNumber 数字必須.
     * @param  boolean $requireSymbol 記号必須.
     */
    public function __construct(
        private int $minLength,
        private bool $requireLetter,
        private bool $requireNumber,
        private bool $requireSymbol,
    ) {}

    /** 最小桁数 */
    public function minLength(): int
    {
        return $this->minLength;
    }

    /** 英字必須か */
    public function requiresLetter(): bool
    {
        return $this->requireLetter;
    }

    /** 数字必須か */
    public function requiresNumber(): bool
    {
        return $this->requireNumber;
    }

    /** 記号必須か */
    public function requiresSymbol(): bool
    {
        return $this->requireSymbol;
    }

    /**
     * 平文パスワードに対する違反メッセージ（翻訳済み）を列挙する。空なら合格
     *
     * @param  string $password 平文パスワード.
     * @return list<string>
     */
    public function validationFailuresForPlainPassword(#[SensitiveParameter] string $password): array
    {
        $failures = [];
        $len = mb_strlen($password, 'UTF-8');
        if ($len < $this->minLength) {
            $failures[] = __('public.member_password.min_chars', ['min' => $this->minLength]);
        }

        if ($this->requireLetter && ! preg_match('/[A-Za-z]/', $password)) {
            $failures[] = __('public.member_password.needs_letter');
        }

        if ($this->requireNumber && ! preg_match('/[0-9]/', $password)) {
            $failures[] = __('public.member_password.needs_number');
        }

        if ($this->requireSymbol && strpbrk($password, self::symbolCharset()) === false) {
            $failures[] = __('public.member_password.needs_symbol');
        }

        return $failures;
    }

    /**
     * 管理画面の設定保存時バリデーション
     *
     * @param  array<string, mixed> $settings
     * @return array<string, list<string>>
     */
    public static function validateAdminSettings(array $settings): array
    {
        $errors = self::validateAdminMinLength($settings);
        foreach (self::validateAdminFlags($settings) as $key => $messages) {
            $errors[$key] = $messages;
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed> $settings
     * @return array<string, list<string>>
     */
    private static function validateAdminMinLength(array $settings): array
    {
        $key = MemberPasswordSettingKey::MinLength->value;
        if (! array_key_exists($key, $settings)) {
            return [];
        }

        $floor = self::minLengthFloor();
        $raw = trim((string) $settings[$key]);
        if ($raw === '' || ! ctype_digit($raw)) {
            return [$key => [__('admin.member_password.admin_min_length', ['min' => $floor])]];
        }

        $min = (int) $raw;
        if ($min < $floor || $min > self::maxLength()) {
            return [$key => [__('admin.member_password.admin_min_length', ['min' => $floor])]];
        }

        return [];
    }

    /**
     * @param  array<string, mixed> $settings
     * @return array<string, list<string>>
     */
    private static function validateAdminFlags(array $settings): array
    {
        $errors = [];

        foreach (MemberPasswordSettingKey::flags() as $flagKey) {
            $key = $flagKey->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }
            $value = (string) $settings[$key];
            if ($value !== '0' && $value !== '1') {
                $errors[$key] = [__('admin.member_password.admin_flag_invalid')];
            }
        }

        return $errors;
    }

    /**
     * 最小桁数を config の floor〜max に収める
     *
     * @param  integer $min 入力された最小桁数.
     */
    public static function clampMinLength(int $min): int
    {
        $floor = self::minLengthFloor();
        $max = self::maxLength();
        if ($min < $floor) {
            return $floor;
        }
        if ($min > $max) {
            return $max;
        }

        return $min;
    }

    /** config の最小桁数下限 */
    private static function minLengthFloor(): int
    {
        $configured = config('shocotte.member_password_policy.min_length_floor');

        return is_numeric($configured) ? (int) $configured : 6;
    }

    /** config の最小桁数上限 */
    private static function maxLength(): int
    {
        $configured = config('shocotte.member_password_policy.max_length');

        return is_numeric($configured) ? (int) $configured : 128;
    }

    /** config の ASCII 記号集合 */
    private static function symbolCharset(): string
    {
        $configured = config('shocotte.member_password_policy.symbol_charset');

        return is_string($configured) && $configured !== ''
            ? $configured
            : '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
    }
}
