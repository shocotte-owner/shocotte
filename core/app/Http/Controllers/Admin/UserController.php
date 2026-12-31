<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Member\Actions\ListAdminMemberLoginHistoryAction;
use App\Domain\Member\Actions\ManuallyVerifyMemberEmailAction;
use App\Domain\Member\Exceptions\MemberNotFound;
use App\Domain\User\Actions\CreateAdminUserAction;
use App\Domain\User\Actions\DeleteAdminUserAction;
use App\Domain\User\Actions\ListAssignableRolesForUserFormAction;
use App\Domain\User\Actions\PaginateAdminUsersAction;
use App\Domain\User\Actions\ShowAdminUserAction;
use App\Domain\User\Actions\UpdateAdminUserAction;
use App\Domain\User\Dto\AdminUserListCriteria;
use App\Http\Requests\UserStoreRequest;
use App\Http\Requests\UserUpdateRequest;
use App\Http\Resources\AdminAssignableRoleResource;
use App\Http\Resources\AdminMemberLoginHistoryResource;
use App\Http\Resources\AdminUserResource;
use App\Models\MemberLoginHistory;
use App\Models\User;
use App\Support\AdminListPerPage;
use App\Support\AdminListQuery;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * 管理: ユーザー CRUD（JSON）
 *
 * 一覧・参照は users.manage。作成・更新・削除はそれぞれ users.create / update / delete
 * （サブは親 users.manage 必須。一覧は backend / customers の 2 本）
 */
readonly class UserController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminUsersAction             $paginateAdminUsers             管理ユーザー一覧
     * @param  ShowAdminUserAction                  $showAdminUser                  ユーザー 1 件
     * @param  ListAssignableRolesForUserFormAction $listAssignableRolesForUserForm ロール候補
     * @param  CreateAdminUserAction                $createAdminUser                ユーザー作成
     * @param  UpdateAdminUserAction                $updateAdminUser                ユーザー更新
     * @param  DeleteAdminUserAction                $deleteAdminUser                ユーザー削除
     * @param  ListAdminMemberLoginHistoryAction    $listAdminMemberLoginHistory    会員ログイン履歴
     * @param  ManuallyVerifyMemberEmailAction      $manuallyVerifyMemberEmail      会員メール手動認証
     */
    public function __construct(
        private PaginateAdminUsersAction $paginateAdminUsers,
        private ShowAdminUserAction $showAdminUser,
        private ListAssignableRolesForUserFormAction $listAssignableRolesForUserForm,
        private CreateAdminUserAction $createAdminUser,
        private UpdateAdminUserAction $updateAdminUser,
        private DeleteAdminUserAction $deleteAdminUser,
        private ListAdminMemberLoginHistoryAction $listAdminMemberLoginHistory,
        private ManuallyVerifyMemberEmailAction $manuallyVerifyMemberEmail,
    ) {}

    /**
     * ユーザー作成・編集フォーム向けロール候補
     *
     * @param  Request $request HTTP リクエスト（includeCustomer=1 で会員ロールも含める）
     */
    public function assignableRoles(Request $request): JsonResponse
    {
        $roles = $this->listAssignableRolesForUserForm->execute(
            $request->boolean('includeCustomer'),
        );

        return response()->json(
            AdminAssignableRoleResource::collection($roles)->resolve(),
        );
    }

    /**
     * 管理ユーザー（admin / editor）一覧
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function indexBackend(Request $request): JsonResponse
    {
        $paginator = $this->paginateAdminUsers->paginateBackend(
            self::listCriteria($request),
            $request->boolean('includeDeleted'),
            AdminListPerPage::resolve($request),
        );

        $paginator->through(fn (User $user) => AdminUserResource::make($user)->resolve());

        return ApiCase::json($paginator);
    }

    /**
     * 会員（customer）一覧
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function indexCustomers(Request $request): JsonResponse
    {
        $paginator = $this->paginateAdminUsers->paginateCustomers(
            self::listCriteria($request),
            $request->boolean('includeDeleted'),
            AdminListPerPage::resolve($request),
        );

        $paginator->through(fn (User $user) => AdminUserResource::make($user)->resolve());

        return ApiCase::json($paginator);
    }

    /**
     * ユーザー 1 件（編集フォーム用）
     *
     * @param  User $user 対象ユーザ.
     */
    public function show(User $user): JsonResponse
    {
        return response()->json(
            AdminUserResource::make($this->showAdminUser->execute($user))->resolve(),
        );
    }

    /**
     * ユーザー作成。パスワードは Domain でハッシュ化し、roleId は roles.id を受け付ける
     *
     * @param  UserStoreRequest $request HTTP リクエスト.
     *
     * @throws Throwable ユーザー作成が失敗した場合.
     */
    public function store(UserStoreRequest $request): JsonResponse
    {
        $user = $this->createAdminUser->execute(
            $request->validated(),
            AuthenticatedUser::id($request),
        );

        return response()->json(AdminUserResource::make($user)->resolve(), 201);
    }

    /**
     * ユーザー更新。パスワードは任意（指定時のみハッシュ化）。email の unique は自身を除外する。
     *
     * @param  UserUpdateRequest $request HTTP リクエスト.
     * @param  User              $user    対象ユーザ.
     *
     * @throws Throwable ユーザー更新が失敗した場合.
     */
    public function update(UserUpdateRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();
        unset($data['password_confirmation'], $data['change_password']);

        $user = $this->updateAdminUser->execute(
            $user,
            $data,
            AuthenticatedUser::require($request),
        );

        return response()->json(AdminUserResource::make($user)->resolve());
    }

    /**
     * 会員ログイン履歴（接続元 IP 含む）。非会員は 404
     *
     * @param  Request $request HTTP リクエスト
     * @param  User    $user    対象ユーザ（退会済み可）
     */
    public function loginHistory(Request $request, User $user): JsonResponse
    {
        try {
            $paginator = $this->listAdminMemberLoginHistory->execute(
                $user,
                AdminListQuery::text($request, 'q'),
                AdminListPerPage::resolve($request),
            );
        } catch (MemberNotFound) {
            abort(404);
        }

        $paginator->through(
            fn (MemberLoginHistory $row) => AdminMemberLoginHistoryResource::make($row)->resolve(),
        );

        return ApiCase::json($paginator);
    }

    /**
     * 会員メールアドレスを手動で認証済みにする
     *
     * @param  User $user 対象会員
     */
    public function verifyMemberEmail(User $user): JsonResponse
    {
        try {
            $verified = $this->manuallyVerifyMemberEmail->execute($user);
        } catch (MemberNotFound) {
            abort(404);
        }

        return response()->json(AdminUserResource::make($verified)->resolve());
    }

    /**
     * ユーザー削除。204 No Content を返す。
     *
     * @param  Request $request HTTP リクエスト.
     * @param  User    $user    対象ユーザ.
     *
     * @throws Throwable ユーザー削除が失敗した場合.
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->deleteAdminUser->execute($user, AuthenticatedUser::id($request));

        return response()->json(status: 204);
    }

    /**
     * HTTPクエリをユーザー一覧条件へ変換する
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function listCriteria(Request $request): AdminUserListCriteria
    {
        return new AdminUserListCriteria(
            q: AdminListQuery::text($request, 'q'),
            sort: AdminListQuery::text($request, 'sort'),
            dir: AdminListQuery::dir($request),
        );
    }
}
