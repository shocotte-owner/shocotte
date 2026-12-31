<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Taxonomy\Actions\CreateCategoryAction;
use App\Domain\Taxonomy\Actions\CreateTagAction;
use App\Domain\Taxonomy\Actions\DeleteCategoryAction;
use App\Domain\Taxonomy\Actions\DeleteTagAction;
use App\Domain\Taxonomy\Actions\ListAdminTaxonomyAction;
use App\Domain\Taxonomy\Actions\UpdateCategoryAction;
use App\Domain\Taxonomy\Actions\UpdateTagAction;
use App\Http\Requests\CategoryRequest;
use App\Http\Requests\TagRequest;
use App\Http\Requests\UpdateCategoryRequest;
use App\Http\Requests\UpdateTagRequest;
use App\Http\Resources\TermResource;
use App\Models\Category;
use App\Models\Tag;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * 管理: カテゴリ・タグの一括管理（JSON）。許可は ability:taxonomy.manage
 */
readonly class TaxonomyController
{
    /**
     * 依存注入
     *
     * @param  ListAdminTaxonomyAction $listAdminTaxonomy タクソノミ一覧
     * @param  CreateCategoryAction    $createCategory    カテゴリ作成
     * @param  DeleteCategoryAction    $deleteCategory    カテゴリ削除
     * @param  CreateTagAction         $createTag         タグ作成
     * @param  DeleteTagAction         $deleteTag         タグ削除
     * @param  UpdateCategoryAction    $updateCategory    カテゴリ更新
     * @param  UpdateTagAction         $updateTag         タグ更新
     */
    public function __construct(
        private ListAdminTaxonomyAction $listAdminTaxonomy,
        private CreateCategoryAction $createCategory,
        private DeleteCategoryAction $deleteCategory,
        private CreateTagAction $createTag,
        private DeleteTagAction $deleteTag,
        private UpdateCategoryAction $updateCategory,
        private UpdateTagAction $updateTag,
    ) {}

    /**
     * カテゴリとタグを名前順でまとめて返す（管理画面が 1 リクエストで両方描画するため）。
     */
    public function index(): JsonResponse
    {
        $result = $this->listAdminTaxonomy->execute();

        return ApiCase::json([
            'categories' => TermResource::collection($result->categories)->resolve(),
            'tags' => TermResource::collection($result->tags)->resolve(),
        ]);
    }

    /**
     * カテゴリ作成。slug 未指定なら name から自動生成し、作成結果を 201 で返す。
     *
     * @param  CategoryRequest $request HTTP リクエスト.
     *
     * @throws Throwable カテゴリ作成が失敗した場合.
     */
    public function storeCategory(CategoryRequest $request): JsonResponse
    {
        $category = $this->createCategory->execute(
            $request->validated(),
            AuthenticatedUser::id($request),
        );

        return response()->json(TermResource::make($category)->resolve(), 201);
    }

    /**
     * カテゴリ削除。204 No Content を返す。
     *
     * @param  Request  $request  HTTP リクエスト.
     * @param  Category $category 削除対象カテゴリ.
     *
     * @throws Throwable カテゴリ削除が失敗した場合.
     */
    public function destroyCategory(Request $request, Category $category): JsonResponse
    {
        $this->deleteCategory->execute($category, AuthenticatedUser::id($request));

        return response()->json(status: 204);
    }

    /**
     * カテゴリ更新。更新結果を TermResource で返す。
     *
     * @param  UpdateCategoryRequest $request  HTTP リクエスト.
     * @param  Category              $category 更新対象カテゴリ.
     *
     * @throws Throwable カテゴリ更新が失敗した場合.
     */
    public function updateCategory(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        $updated = $this->updateCategory->execute(
            $category,
            $request->validated(),
            AuthenticatedUser::id($request),
        );

        return response()->json(TermResource::make($updated)->resolve());
    }

    /**
     * タグ作成。slug 未指定なら name から自動生成し、作成結果を 201 で返す。
     *
     * @param  TagRequest $request HTTP リクエスト.
     *
     * @throws Throwable タグ作成が失敗した場合.
     */
    public function storeTag(TagRequest $request): JsonResponse
    {
        $tag = $this->createTag->execute(
            $request->validated(),
            AuthenticatedUser::id($request),
        );

        return response()->json(TermResource::make($tag)->resolve(), 201);
    }

    /**
     * タグ削除。204 No Content を返す。
     *
     * @param  Request $request HTTP リクエスト.
     * @param  Tag     $tag     削除対象タグ.
     *
     * @throws Throwable タグ削除が失敗した場合.
     */
    public function destroyTag(Request $request, Tag $tag): JsonResponse
    {
        $this->deleteTag->execute($tag, AuthenticatedUser::id($request));

        return response()->json(status: 204);
    }

    /**
     * タグ更新。更新結果を TermResource で返す。
     *
     * @param  UpdateTagRequest $request HTTP リクエスト.
     * @param  Tag              $tag     更新対象タグ.
     *
     * @throws Throwable タグ更新が失敗した場合.
     */
    public function updateTag(UpdateTagRequest $request, Tag $tag): JsonResponse
    {
        $updated = $this->updateTag->execute(
            $tag,
            $request->validated(),
            AuthenticatedUser::id($request),
        );

        return response()->json(TermResource::make($updated)->resolve());
    }
}
