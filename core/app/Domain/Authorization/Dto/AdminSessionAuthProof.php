<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Support\Carbon;

/**
 * 管理認証の完了証明
 *
 * セッションへ置く。コードや秘密鍵は含めない。
 */
final readonly class AdminSessionAuthProof
{
    /** セッション上のキー */
    public const string SESSION_KEY = 'admin.two_factor_proof';

    /**
     * @param  integer                   $userId          ユーザー ID
     * @param  integer                   $authVersion     ユーザー認証世代
     * @param  integer                   $settingsVersion 設定版
     * @param  AdminSessionAuthCondition $condition       適用した条件
     * @param  Carbon                    $confirmedAt     確認時刻
     */
    public function __construct(
        public int $userId,
        public int $authVersion,
        public int $settingsVersion,
        public AdminSessionAuthCondition $condition,
        public Carbon $confirmedAt,
    ) {}

    /**
     * セッションから読む。欠落や型の不一致は null
     *
     * @param  mixed $payload セッション上の値
     */
    public static function fromSession(mixed $payload): ?self
    {
        if (! is_array($payload)) {
            return null;
        }

        $userId = self::positiveInt($payload['user_id'] ?? null);
        $authVersion = self::nonNegativeInt($payload['auth_version'] ?? null);
        $settingsVersion = self::nonNegativeInt($payload['settings_version'] ?? null);
        $condition = self::condition($payload['condition'] ?? null);
        $confirmedAt = self::confirmedAt($payload['confirmed_at'] ?? null);
        if (
            $userId === null
            || $authVersion === null
            || $settingsVersion === null
            || $condition === null
            || $confirmedAt === null
        ) {
            return null;
        }

        return new self($userId, $authVersion, $settingsVersion, $condition, $confirmedAt);
    }

    /**
     * 1 以上の整数だけ通す
     *
     * @param  mixed $value セッション上の値
     */
    private static function positiveInt(mixed $value): ?int
    {
        if (! is_int($value) || $value < 1) {
            return null;
        }

        return $value;
    }

    /**
     * 0 以上の整数だけ通す
     *
     * @param  mixed $value セッション上の値
     */
    private static function nonNegativeInt(mixed $value): ?int
    {
        if (! is_int($value) || $value < 0) {
            return null;
        }

        return $value;
    }

    /**
     * 既知の条件だけ通す
     *
     * @param  mixed $value セッション上の値
     */
    private static function condition(mixed $value): ?AdminSessionAuthCondition
    {
        if (! is_string($value)) {
            return null;
        }

        return AdminSessionAuthCondition::tryFrom($value);
    }

    /**
     * 解釈できる確認時刻だけ通す
     *
     * @param  mixed $value セッション上の値
     */
    private static function confirmedAt(mixed $value): ?Carbon
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        try {
            return Carbon::parse($value);
        } catch (InvalidFormatException) {
            return null;
        }
    }

    /**
     * セッションへ保存する配列
     *
     * @return array{
     *     user_id: int,
     *     auth_version: int,
     *     settings_version: int,
     *     condition: string,
     *     confirmed_at: string
     * }
     */
    public function toSession(): array
    {
        return [
            'user_id' => $this->userId,
            'auth_version' => $this->authVersion,
            'settings_version' => $this->settingsVersion,
            'condition' => $this->condition->value,
            'confirmed_at' => $this->confirmedAt->toAtomString(),
        ];
    }
}
