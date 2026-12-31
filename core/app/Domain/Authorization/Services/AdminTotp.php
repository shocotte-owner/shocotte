<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use InvalidArgumentException;
use OTPHP\Exception\SecretDecodingException;
use OTPHP\TOTP;
use Symfony\Component\Clock\NativeClock;

/**
 * OTPHP による TOTP と登録 URI の生成・検証
 */
final class AdminTotp
{
    /**
     * 受理できる未使用の時刻ステップ。不一致は null
     *
     * @param string       $base32Secret Base32 の秘密鍵
     * @param string       $code         利用者が入力したコード
     * @param integer      $timestamp    検証時刻の UNIX 秒
     * @param integer|null $lastUsedStep 受理済みの最大ステップ
     */
    public function matchingStep(string $base32Secret, string $code, int $timestamp, ?int $lastUsedStep): ?int
    {
        if ($code === '' || $timestamp < 0 || preg_match('/\A[0-9]{'.$this->digits().'}\z/', $code) !== 1) {
            return null;
        }

        try {
            $totp = $this->configuredTotp($base32Secret);
            $period = $totp->getPeriod();
            $current = intdiv($timestamp, $period);
            $window = max(0, (int) config('shocotte.admin_two_factor.totp.window_steps'));
            $matched = null;
            for ($step = max(0, $current - $window); $step <= $current + $window; $step++) {
                if ($lastUsedStep !== null && $step <= $lastUsedStep) {
                    continue;
                }
                if ($totp->verify($code, max(0, $step * $period))) {
                    $matched = $step;
                }
            }

            return $matched;
        } catch (SecretDecodingException) {
            return null;
        }
    }

    /**
     * 現在の設定で、Base32 秘密鍵からコードを作る
     *
     * @param string  $base32Secret Base32 の秘密鍵
     * @param integer $timestamp    UNIX 秒
     */
    public function currentCode(string $base32Secret, int $timestamp): string
    {
        if ($timestamp < 0) {
            return '';
        }
        try {
            return $this->configuredTotp($base32Secret)->at($timestamp);
        } catch (SecretDecodingException) {
            return '';
        }
    }

    /** 160 ビットの秘密鍵を Base32 で生成する */
    public function generateSecret(): string
    {
        return TOTP::generate(new NativeClock, 20)->getSecret();
    }

    /**
     * 認証アプリへ登録する URI を生成する
     *
     * @param string $secret  Base32 の秘密鍵
     * @param string $issuer  発行者
     * @param string $account アカウント名
     */
    public function provisioningUri(string $secret, string $issuer, string $account): string
    {
        if ($issuer === '' || $account === '') {
            throw new InvalidArgumentException('Issuer and account must not be empty.');
        }
        $totp = $this->configuredTotp($secret);
        $totp->setIssuer($issuer);
        $totp->setLabel($account);

        return $totp->getProvisioningUri();
    }

    /**
     * 設定値を適用した TOTP を用意する
     *
     * @param string $secret Base32 の秘密鍵
     */
    private function configuredTotp(string $secret): TOTP
    {
        $normalized = strtoupper((string) preg_replace('/\s+/', '', $secret));
        $normalized = rtrim($normalized, '=');
        if (strlen($normalized) < 2) {
            throw new SecretDecodingException('The secret must contain at least one byte.');
        }
        $algorithm = (string) config('shocotte.admin_two_factor.totp.algorithm');

        return TOTP::create(
            secret: $normalized,
            period: max(1, (int) config('shocotte.admin_two_factor.totp.period_seconds')),
            digest: in_array($algorithm, ['sha1', 'sha256', 'sha512'], true) ? $algorithm : 'sha1',
            digits: $this->digits(),
            clock: new NativeClock,
        );
    }

    /**
     * 設定された桁数
     *
     * @return positive-int
     */
    private function digits(): int
    {
        return max(1, (int) config('shocotte.admin_two_factor.totp.digits'));
    }
}
