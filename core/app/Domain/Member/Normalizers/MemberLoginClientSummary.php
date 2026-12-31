<?php

declare(strict_types=1);

namespace App\Domain\Member\Normalizers;

/**
 * User-Agent から訪問者向けに短いクライアント概要を組み立てる
 */
final readonly class MemberLoginClientSummary
{
    /**
     * ブラウザ名と OS 名の簡易ラベル（例: Chrome / Windows）
     *
     * @param  string|null $userAgent User-Agent ヘッダ.
     */
    public static function fromUserAgent(?string $userAgent): string
    {
        if ($userAgent === null || trim($userAgent) === '') {
            return '';
        }

        $ua = $userAgent;

        $browser = match (true) {
            stripos($ua, 'Edg/') !== false => 'Edge',
            stripos($ua, 'OPR/') !== false, stripos($ua, 'Opera') !== false => 'Opera',
            stripos($ua, 'Chrome/') !== false => 'Chrome',
            stripos($ua, 'Firefox/') !== false => 'Firefox',
            stripos($ua, 'Safari/') !== false => 'Safari',
            default => 'Browser',
        };

        $os = match (true) {
            stripos($ua, 'Windows NT') !== false => 'Windows',
            stripos($ua, 'Android') !== false => 'Android',
            stripos($ua, 'iPhone') !== false, stripos($ua, 'iPad') !== false => 'iOS',
            stripos($ua, 'Mac OS X') !== false, stripos($ua, 'Macintosh') !== false => 'macOS',
            stripos($ua, 'Linux') !== false => 'Linux',
            default => 'OS',
        };

        return $browser.' / '.$os;
    }
}
