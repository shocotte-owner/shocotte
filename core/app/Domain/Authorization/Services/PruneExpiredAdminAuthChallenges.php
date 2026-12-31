<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Models\AdminAuthChallenge;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

/**
 * 期限切れの認証要求と、HMAC 鍵が変わった要求を削除する
 *
 * 登録準備の暗号文は要求行にあるため、行の削除で消える。
 */
final class PruneExpiredAdminAuthChallenges
{
    /**
     * @param  AdminAuthCodeMac $codeMac メールコードの HMAC
     */
    public function __construct(private readonly AdminAuthCodeMac $codeMac) {}

    /**
     * 削除した行数
     *
     * @param  Carbon|null $now 判定時刻。未指定なら現在
     */
    public function prune(?Carbon $now = null): int
    {
        $now ??= Carbon::now();
        $keyId = $this->codeMac->keyId();

        return AdminAuthChallenge::query()
            ->where(function (Builder $query) use ($now, $keyId): void {
                $query->where('expires_at', '<', $now)
                    ->orWhere(function (Builder $rotated) use ($keyId): void {
                        $rotated->whereNotNull('hmac_key_id')
                            ->where('hmac_key_id', '!=', $keyId);
                    });
            })
            ->delete();
    }
}
