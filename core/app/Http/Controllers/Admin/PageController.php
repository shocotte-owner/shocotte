<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Content\Exceptions\ContentUpdateConflict;
use App\Domain\McpOAuth\Actions\EnforceMcpContentOAuthScope;
use App\Domain\Page\Actions\CreatePageAction;
use App\Domain\Page\Actions\DeletePageAction;
use App\Domain\Page\Actions\LoadAdminPageAction;
use App\Domain\Page\Actions\PaginateAdminPagesAction;
use App\Domain\Page\Actions\UpdatePageAction;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Exceptions\ArticlesParentPageProtected;
use App\Domain\Page\Exceptions\NotFoundPageProtected;
use App\Domain\Page\Exceptions\PageSlugAlreadyInUse;
use App\Enums\ContentStatus;
use App\Http\Requests\PageRequest;
use App\Http\Resources\AdminPageResource;
use App\Models\Page;
use App\Support\AdminContentListQuery;
use App\Support\AdminListPerPage;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use App\Support\ContentOptimisticLock;
use App\Support\UniqueSlugHttp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * 管理: 固定ページ CRUD（JSON）
 *
 * HTTP 許可は routes/api.php の ability:pages.manage に委ね、Controller は入力検証・
 * 永続化・整形に徹する。出力は AdminPageResource に集約して契約を一本化する。
 */
readonly class PageController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminPagesAction    $paginateAdminPages    ページ一覧
     * @param  LoadAdminPageAction         $loadAdminPage         ページ詳細
     * @param  CreatePageAction            $createPage            ページ作成
     * @param  UpdatePageAction            $updatePage            ページ更新
     * @param  DeletePageAction            $deletePage            ページ削除
     * @param  EnforceMcpContentOAuthScope $mcpContentOAuthScopes MCP OAuth scope 強制
     */
    public function __construct(
        private PaginateAdminPagesAction $paginateAdminPages,
        private LoadAdminPageAction $loadAdminPage,
        private CreatePageAction $createPage,
        private UpdatePageAction $updatePage,
        private DeletePageAction $deletePage,
        private EnforceMcpContentOAuthScope $mcpContentOAuthScopes,
    ) {}

    /**
     * 一覧（既定は ID 昇順・ページネーション）。
     *
     * 本文 body は一覧では不要かつ重いので、select するカラムから外して転送量を抑える。
     * through() で各要素だけ Resource 整形し、paginate の top-level 構造（data / links /
     * meta）はそのまま維持する（json_encode 時に $model を渡すのと同じ形をフロントに保つ）。
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function index(Request $request): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        $pages = $this->paginateAdminPages->execute(
            AdminContentListQuery::criteria($request),
            AdminListPerPage::resolve($request),
        );

        $pages->through(fn (AdminPageResult $page) => AdminPageResource::make($page)->resolve());

        return ApiCase::json($pages);
    }

    /**
     * 1 件取得。ルートモデルバインディングで解決したページを body 込みで返す。
     *
     * @param Request $request HTTP リクエスト
     * @param Page    $page    取得対象ページ
     */
    public function show(Request $request, Page $page): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        $page = $this->loadAdminPage->execute($page);

        return response()->json(AdminPageResource::make($page)->resolve());
    }

    /**
     * 新規作成。検証済みデータで作成し、作成結果を 201 で返す。
     *
     * @param PageRequest $request HTTP リクエスト.
     *
     * @throws Throwable ページ作成に失敗した場合.
     */
    public function store(PageRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $status = ContentStatus::from(
            is_string($validated['status'] ?? null)
                ? $validated['status']
                : ContentStatus::Draft->value,
        );
        $this->mcpContentOAuthScopes->assertCreate($request, $status);

        try {
            $page = $this->createPage->execute(
                $validated,
                AuthenticatedUser::id($request),
            );
        } catch (PageSlugAlreadyInUse) {
            UniqueSlugHttp::throwConflict();
        }

        return response()->json(AdminPageResource::make($page)->resolve(), 201);
    }

    /**
     * 更新。slug の unique 判定から自身を除外するため PageRequest が route から id を参照する。
     *
     * @param PageRequest $request HTTP リクエスト.
     * @param Page        $page    更新対象ページ.
     *
     * @throws Throwable ページ更新に失敗した場合.
     */
    public function update(PageRequest $request, Page $page): JsonResponse
    {
        $validated = $request->validated();
        $incoming = ContentStatus::from(
            is_string($validated['status'] ?? null)
                ? $validated['status']
                : $page->status->value,
        );
        $this->mcpContentOAuthScopes->assertUpdate($request, $page->status, $incoming);

        try {
            $page = $this->updatePage->execute(
                $page,
                $validated,
                AuthenticatedUser::id($request),
            );
        } catch (ContentUpdateConflict) {
            return ApiCase::json(ContentOptimisticLock::conflictPayload(), 409);
        } catch (PageSlugAlreadyInUse) {
            UniqueSlugHttp::throwConflict();
        } catch (NotFoundPageProtected) {
            abort(403, __('admin.errors.not_found_page_protected'));
        }

        return response()->json(AdminPageResource::make($page)->resolve());
    }

    /**
     * 削除。本文なしの 204 No Content を返す。
     *
     * @param Request $request HTTP リクエスト.
     * @param Page    $page    削除対象ページ.
     *
     * @throws Throwable ページ削除に失敗した場合.
     */
    public function destroy(Request $request, Page $page): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertNotMcpOAuth($request);

        try {
            $this->deletePage->execute(
                $page,
                AuthenticatedUser::id($request),
            );
        } catch (ArticlesParentPageProtected) {
            abort(403, __('admin.errors.articles_parent_cannot_delete'));
        } catch (NotFoundPageProtected) {
            abort(403, __('admin.errors.not_found_page_protected'));
        }

        return response()->json(status: 204);
    }
}
