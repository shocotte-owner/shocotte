<?php

declare(strict_types=1);

namespace App\Domain\Member\Normalizers;

use Illuminate\Support\Str;

/**
 * 接続元 IP の保存用ラベル
 * - 管理者向けにフル IP を保持する。会員 API には載せない
 */
final readonly class MemberLoginConnectionSummary
{
    /**
     * フルIPを保存用文字列へ正規化する（取得不可時は空文字）
     *
     * @param  string|null $ipAddress 接続元IP
     */
    public static function fromIp(?string $ipAddress): string
    {
        if ($ipAddress === null || $ipAddress === '') {
            return '';
        }

        return Str::limit($ipAddress, 255, '', preserveWords: false);
    }
}
