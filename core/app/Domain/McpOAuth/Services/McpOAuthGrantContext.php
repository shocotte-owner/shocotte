<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Services;

use DateTimeImmutable;

/**
 * 発行中の access／refresh が属する grant をリクエスト単位で保持する
 */
final class McpOAuthGrantContext
{
    private ?string $grantId = null;

    private ?DateTimeImmutable $initialExpiresAt = null;

    /**
     * 初回発行で grant と refresh が共有する絶対期限を予約する
     *
     * @param DateTimeImmutable $expiresAt Grant／refresh の絶対期限
     */
    public function planInitialExpiresAt(DateTimeImmutable $expiresAt): void
    {
        $this->initialExpiresAt = $expiresAt;
    }

    /**
     * 予約済みの初回絶対期限を返す
     */
    public function initialExpiresAt(): ?DateTimeImmutable
    {
        return $this->initialExpiresAt;
    }

    /**
     * 発行に使う grant を設定
     *
     * @param string $grantId Grant 識別子
     */
    public function begin(string $grantId): void
    {
        $this->grantId = $grantId;
    }

    /**
     * 現在の grant 識別子を返す
     */
    public function grantId(): ?string
    {
        return $this->grantId;
    }

    /**
     * リクエスト終了時に grant 参照を捨てる
     */
    public function clear(): void
    {
        $this->grantId = null;
        $this->initialExpiresAt = null;
    }
}
