<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Normalizers\MemberLoginClientSummary;
use App\Domain\Member\Normalizers\MemberLoginConnectionSummary;
use App\Models\MemberLoginHistory;
use App\Models\User;

/**
 * 会員ログイン成功時に `member_login_histories` へ 1 件追記し、保持上限があれば件数を維持する
 */
final readonly class MemberLoginHistoryRecorder
{
    /**
     * @param  MemberLoginHistoryLimits $limits ログイン履歴設定
     */
    public function __construct(private MemberLoginHistoryLimits $limits) {}

    /**
     * ログイン（セッション確立）成功直後に呼ぶ
     *
     * @param  User               $user    ログインしたユーザー
     * @param  MemberLoginContext $context 接続情報
     */
    public function record(User $user, MemberLoginContext $context): void
    {
        if ($user->canAccessBackend()) {
            return;
        }

        $retentionMax = $this->limits->resolvedRetentionMax();

        MemberLoginHistory::query()->create([
            'user_id' => $user->id,
            'logged_in_at' => now(),
            'client_summary' => MemberLoginClientSummary::fromUserAgent($context->userAgent),
            'connection_summary' => MemberLoginConnectionSummary::fromIp($context->ipAddress),
        ]);

        if ($retentionMax === null) {
            return;
        }

        $keepIds = MemberLoginHistory::query()
            ->where('user_id', $user->id)
            ->orderByDesc('logged_in_at')
            ->orderByDesc('id')
            ->limit($retentionMax)
            ->pluck('id');

        if ($keepIds->isEmpty()) {
            return;
        }

        MemberLoginHistory::query()
            ->where('user_id', $user->id)
            ->whereNotIn('id', $keepIds->all())
            ->delete();
    }
}
