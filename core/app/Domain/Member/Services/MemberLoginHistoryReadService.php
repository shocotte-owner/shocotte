<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Models\MemberLoginHistory;
use App\Models\User;
use App\Support\AdminListPerPage;
use App\Support\SqlLike;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * 会員ログイン履歴の検索
 */
final readonly class MemberLoginHistoryReadService
{
    /**
     * @param  MemberLoginHistoryLimits $limits ログイン履歴設定
     */
    public function __construct(private MemberLoginHistoryLimits $limits) {}

    /**
     * 管理画面向け履歴を新しい順にページングする
     *
     * @param  User         $user    対象ユーザー
     * @param  string|null  $query   検索語
     * @param  integer|null $perPage ページあたり件数
     * @return LengthAwarePaginator<int, MemberLoginHistory>
     */
    public function paginateForAdmin(User $user, ?string $query, ?int $perPage = null): LengthAwarePaginator
    {
        $builder = MemberLoginHistory::query()
            ->where('user_id', $user->id);

        $this->applySearchFilter($builder, $query);

        return $builder
            ->orderByDesc('logged_in_at')
            ->orderByDesc('id')
            ->paginate(AdminListPerPage::normalize($perPage));
    }

    /**
     * 公開マイページ向け履歴を表示上限まで返す
     *
     * @param  User $user 対象ユーザー
     * @return Collection<int, MemberLoginHistory>
     */
    public function listForMember(User $user): Collection
    {
        if (! $this->limits->isVisibleOnPublicSite()) {
            return collect();
        }

        return MemberLoginHistory::query()
            ->where('user_id', $user->id)
            ->orderByDesc('logged_in_at')
            ->orderByDesc('id')
            ->limit($this->limits->resolvedDisplayMax())
            ->get();
    }

    /**
     * 検索語を端末・接続元・日時へ適用する
     *
     * @param  Builder<MemberLoginHistory> $builder 履歴検索
     * @param  string|null                 $query   検索語
     */
    private function applySearchFilter(Builder $builder, ?string $query): void
    {
        if ($query === null) {
            return;
        }

        $like = SqlLike::contains($query);
        $date = $this->normalizeDate($query);

        $builder->where(function (Builder $inner) use ($like, $date): void {
            $inner->where('client_summary', 'like', $like)
                ->orWhere('connection_summary', 'like', $like)
                ->orWhere('logged_in_at', 'like', $like);

            if ($date !== null) {
                $tz = (string) config('app.timezone', 'UTC');
                $day = Carbon::createFromFormat('Y-m-d', $date, $tz);
                if ($day !== null) {
                    $inner->orWhereBetween('logged_in_at', [
                        $day->copy()->startOfDay(),
                        $day->copy()->endOfDay(),
                    ]);
                }
            }
        });
    }

    /**
     * Y-m-d形式の検索語を正規化する
     *
     * @param  string $query 検索語
     */
    private function normalizeDate(string $query): ?string
    {
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $query)) {
            return null;
        }

        $tz = (string) config('app.timezone', 'UTC');
        $parsed = Carbon::createFromFormat('Y-m-d', $query, $tz);

        if ($parsed === null || $parsed->format('Y-m-d') !== $query) {
            return null;
        }

        return $query;
    }
}
