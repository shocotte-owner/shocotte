<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Domain\User\Dto\AdminUserListCriteria;
use App\Models\User;
use App\Support\AdminListPerPage;
use App\Support\AdminListSort;
use App\Support\SqlLike;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

/**
 * ユーザーの検索・取得
 */
final class UserReadService
{
    /** @var list<string> */
    private const array SORTABLE_COLUMNS = [
        'id',
        'name',
        'email',
        'role',
        'created_at',
        'email_verified_at',
    ];

    private const int ACTIVITY_CAUSER_SUGGEST_LIMIT = 20;

    /**
     * 管理ユーザー一覧（会員以外。入場フラグは見ない）
     *
     * @param  AdminUserListCriteria $criteria       一覧絞込・ソート
     * @param  boolean               $includeDeleted Soft delete 済みを含めるか
     * @param  integer|null          $perPage        ページあたり件数
     * @return LengthAwarePaginator<int, User>
     */
    public function paginateBackend(
        AdminUserListCriteria $criteria,
        bool $includeDeleted,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = $this->baseQuery($includeDeleted);
        $this->applyFilters($builder, $criteria);
        [$column, $dir] = $this->resolveOrder($criteria, 'id', 'asc');

        return $builder
            ->backendUsers()
            ->with('assignedRole')
            ->orderBy($column, $dir)
            ->paginate(
                AdminListPerPage::normalize($perPage),
                ['id', 'name', 'email', 'role', 'role_id', 'login_disabled', 'is_superuser', 'deleted_at'],
            );
    }

    /**
     * 会員（customer）一覧
     *
     * @param  AdminUserListCriteria $criteria       一覧絞込・ソート
     * @param  boolean               $includeDeleted Soft delete 済みを含めるか
     * @param  integer|null          $perPage        ページあたり件数
     * @return LengthAwarePaginator<int, User>
     */
    public function paginateCustomers(
        AdminUserListCriteria $criteria,
        bool $includeDeleted,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = $this->baseQuery($includeDeleted);
        $this->applyFilters($builder, $criteria);
        [$column, $dir] = $this->resolveOrder($criteria, 'id', 'asc');

        return $builder
            ->customers()
            ->with('assignedRole')
            ->orderBy($column, $dir)
            ->paginate(
                AdminListPerPage::normalize($perPage),
                ['id', 'name', 'email', 'role', 'role_id', 'login_disabled', 'is_superuser', 'email_verified_at', 'deleted_at'],
            );
    }

    /**
     * メールアドレスでユーザーを 1 件取得
     *
     * @param  string $email メールアドレス
     */
    public function findByEmail(string $email): ?User
    {
        return User::query()->where('email', $email)->first();
    }

    /**
     * AdminUserResource 用に assignedRole を載せる
     *
     * @param  User $user 対象
     */
    public function withAssignedRole(User $user): User
    {
        $user->loadMissing('assignedRole');

        return $user;
    }

    /** 有効な会員数（soft delete 除外）を返す */
    public function countActiveCustomers(): int
    {
        return User::query()->customers()->count();
    }

    /**
     * 操作履歴フィルタ用の実行者候補（名前部分一致・件数上限）
     *
     * @param  string|null $q 名前の検索語。空なら候補なし
     * @return Collection<int, array{id: int, name: string}>
     */
    public function listActivityCauserOptions(?string $q): Collection
    {
        if ($q === null || $q === '') {
            return collect();
        }

        $like = SqlLike::contains($q);

        return User::query()
            ->where('name', 'like', $like)
            ->orderBy('name')
            ->orderBy('id')
            ->limit(self::ACTIVITY_CAUSER_SUGGEST_LIMIT)
            ->get(['id', 'name', 'email'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => UserDisplayName::label($user->name, $user->email),
            ]);
    }

    /**
     * @param  boolean $includeDeleted Soft delete 済みを含めるか
     * @return Builder<User>
     */
    private function baseQuery(bool $includeDeleted): Builder
    {
        return $includeDeleted ? User::withTrashed() : User::query();
    }

    /**
     * name / email の部分一致をクエリに適用する
     *
     * @param  Builder<User>         $builder  クエリ
     * @param  AdminUserListCriteria $criteria 一覧条件
     */
    private function applyFilters(Builder $builder, AdminUserListCriteria $criteria): void
    {
        if ($criteria->q === null) {
            return;
        }

        $like = SqlLike::contains($criteria->q);
        $builder->where(function (Builder $nested) use ($like): void {
            $nested->where('name', 'like', $like)
                ->orWhere('email', 'like', $like);
        });
    }

    /**
     * ホワイトリスト検証済みの orderBy 引数を返す
     *
     * @param  AdminUserListCriteria $criteria      一覧条件
     * @param  string                $defaultColumn Sort 未指定時の列
     * @param  'asc'|'desc'          $defaultDir    Sort 未指定時の向き
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    private function resolveOrder(
        AdminUserListCriteria $criteria,
        string $defaultColumn,
        string $defaultDir,
    ): array {
        return AdminListSort::resolve(
            $criteria->sort,
            $criteria->dir,
            self::SORTABLE_COLUMNS,
            $defaultColumn,
            $defaultDir,
        );
    }
}
