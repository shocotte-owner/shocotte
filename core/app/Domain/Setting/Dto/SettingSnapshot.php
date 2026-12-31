<?php

declare(strict_types=1);

namespace App\Domain\Setting\Dto;

/**
 * 1回の読取で確定したサイト設定
 */
final readonly class SettingSnapshot
{
    /**
     * @param array<string, string|null> $values 設定値
     */
    public function __construct(private array $values) {}

    /**
     * 設定値を取得する
     *
     * @param string      $key     設定キー
     * @param string|null $default 既定値
     */
    public function get(string $key, ?string $default = null): ?string
    {
        return $this->values[$key] ?? $default;
    }

    /**
     * 全設定値を返す
     *
     * @return array<string, string|null>
     */
    public function all(): array
    {
        return $this->values;
    }

    /**
     * 指定値を反映した新しいsnapshotを返す
     *
     * @param array<string, string|null> $values 上書き値
     */
    public function with(array $values): self
    {
        return new self([...$this->values, ...$values]);
    }
}
