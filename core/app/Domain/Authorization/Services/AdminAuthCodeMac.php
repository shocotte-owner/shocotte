<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

/**
 * 短い認証コードの HMAC と、高エントロピー復旧コードのハッシュ
 *
 * HMAC の鍵は DB に置かず APP_KEY を使う。鍵が変わると keyId が変わり、
 * その印が付いた要求は定期削除で消える。
 */
final class AdminAuthCodeMac
{
    /**
     * 現在の HMAC 鍵の識別子
     */
    public function keyId(): string
    {
        return substr(hash('sha256', $this->key()), 0, 16);
    }

    /**
     * 要求 ID とコードから HMAC を作る
     *
     * @param  string $challengeId 要求 ID
     * @param  string $code        認証コード
     */
    public function sign(string $challengeId, string $code): string
    {
        return hash_hmac('sha256', $challengeId."\n".$code, $this->key());
    }

    /**
     * 保存済み HMAC と一致するか。比較は定数時間
     *
     * @param  string $challengeId 要求 ID
     * @param  string $code        認証コード
     * @param  string $stored      保存済み HMAC
     */
    public function matches(string $challengeId, string $code, string $stored): bool
    {
        return hash_equals($this->sign($challengeId, $code), $stored);
    }

    /**
     * リカバリーコード、またはスーパーユーザ発行の復旧コードのハッシュ
     *
     * @param  string $code 平文コード
     */
    public function hashHighEntropyCode(string $code): string
    {
        return hash('sha256', $code);
    }

    /**
     * APP_KEY。base64: 接頭辞は復号してから使う
     */
    private function key(): string
    {
        $configured = (string) config('app.key');
        if (str_starts_with($configured, 'base64:')) {
            $decoded = base64_decode(substr($configured, 7), true);
            if (is_string($decoded) && $decoded !== '') {
                return $decoded;
            }
        }

        return $configured;
    }
}
