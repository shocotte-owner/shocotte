<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Article\Actions\ChangeAdminArticleStatusAction;
use App\Domain\Article\Actions\CreateAdminArticleAction;
use App\Domain\Article\Actions\DeleteAdminArticleAction;
use App\Domain\Article\Actions\GetArticleOrderAction;
use App\Domain\Article\Actions\LoadAdminArticleAction;
use App\Domain\Article\Actions\PaginateAdminArticlesAction;
use App\Domain\Article\Actions\ReorderArticlesAction;
use App\Domain\Article\Actions\UpdateAdminArticleAction;
use App\Domain\Article\Exceptions\ArticleOrderConflict;
use App\Domain\Article\Exceptions\ArticleSlugAlreadyInUse;
use App\Domain\Article\Exceptions\InvalidArticleTaxonomyReferences;
use App\Domain\Content\Exceptions\ContentUpdateConflict;
use App\Domain\McpOAuth\Actions\EnforceMcpContentOAuthScope;
use App\Enums\ContentStatus;
use App\Http\Requests\ArticleOrderItemsRequest;
use App\Http\Requests\ArticleReorderRequest;
use App\Http\Requests\ArticleRequest;
use App\Http\Requests\ArticleStatusRequest;
use App\Http\Resources\AdminArticleResource;
use App\Models\Article;
use App\Support\AdminContentListQuery;
use App\Support\AdminListPerPage;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use App\Support\ContentOptimisticLock;
use App\Support\UniqueSlugHttp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 管理: 記事 CRUD（JSON）
 *
 * HTTP 許可は routes/api.php の ability:articles.manage に委ねる。Controller は
 * 受け取り・委譲・レスポンスに徹する
 */
readonly class ArticleController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminArticlesAction    $paginateAdminArticles    記事一覧
     * @param  LoadAdminArticleAction         $loadAdminArticle         記事詳細先読み
     * @param  CreateAdminArticleAction       $createAdminArticle       記事作成
     * @param  UpdateAdminArticleAction       $updateAdminArticle       記事更新
     * @param  ChangeAdminArticleStatusAction $changeAdminArticleStatus Status のみ更新
     * @param  DeleteAdminArticleAction       $deleteAdminArticle       記事削除
     * @param  GetArticleOrderAction          $getArticleOrder          表示順取得
     * @param  ReorderArticlesAction          $reorderArticles          表示順保存
     * @param  EnforceMcpContentOAuthScope    $mcpContentOAuthScopes    MCP OAuth scope 強制
     */
    public function __construct(
        private PaginateAdminArticlesAction $paginateAdminArticles,
        private LoadAdminArticleAction $loadAdminArticle,
        private CreateAdminArticleAction $createAdminArticle,
        private UpdateAdminArticleAction $updateAdminArticle,
        private ChangeAdminArticleStatusAction $changeAdminArticleStatus,
        private DeleteAdminArticleAction $deleteAdminArticle,
        private GetArticleOrderAction $getArticleOrder,
        private ReorderArticlesAction $reorderArticles,
        private EnforceMcpContentOAuthScope $mcpContentOAuthScopes,
    ) {}

    /**
     * 記事一覧の表示順編集用データ
     *
     * @param Request $request HTTP リクエスト
     */
    public function order(Request $request): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        $snapshot = $this->getArticleOrder->execute();

        return response()->json([
            'orderedIds' => $snapshot['orderedIds'],
            'revision' => $snapshot['revision'],
        ]);
    }

    /**
     * 表示順編集中の現在ページ記事
     *
     * @param ArticleOrderItemsRequest $request HTTP リクエスト
     */
    public function orderItems(ArticleOrderItemsRequest $request): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        /** @var list<int> $ids */
        $ids = array_map(
            static fn (mixed $id): int => (int) $id,
            $request->validated('ids'),
        );
        $items = $this->getArticleOrder->items($ids)
            ->map(static fn (Article $article): array => AdminArticleResource::make($article)->resolve())
            ->values()
            ->all();

        return response()->json(['items' => $items]);
    }

    /**
     * 記事表示順を一括保存する
     *
     * @param ArticleReorderRequest $request HTTP リクエスト
     *
     * @throws Throwable 永続化に失敗した場合
     */
    public function reorder(ArticleReorderRequest $request): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertUpdate(
            $request,
            ContentStatus::Draft,
            ContentStatus::Draft,
        );

        /** @var list<int> $orderedIds */
        $orderedIds = array_map(
            static fn (mixed $id): int => (int) $id,
            $request->validated('ordered_ids'),
        );

        try {
            $this->reorderArticles->execute(
                $orderedIds,
                (string) $request->validated('revision'),
            );
        } catch (ArticleOrderConflict) {
            return response()->json([
                'message' => __('admin.ui.forms.articleReorderConflict'),
            ], 409);
        }

        return response()->json(status: 204);
    }

    /**
     * 一覧（更新日時の新しい順）。body/excerpt/関連は select/load しないため軽量。
     *
     * AdminArticleResource がそれらのキーを whenHas/whenLoaded で自動的に省く前提で、
     * ここでは一覧に必要な列だけを select する。through() で top-level のページネーション
     * 構造を保ったまま各要素だけ整形する。

     *
     * @param  Request $request HTTP リクエスト.
     */
    public function index(Request $request): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        $articles = $this->paginateAdminArticles->execute(
            AdminContentListQuery::criteria($request),
            AdminListPerPage::resolve($request),
        );

        $articles->through(fn (Article $article) => AdminArticleResource::make($article)->resolve());

        return ApiCase::json($articles);
    }

    /**
     * 詳細。編集フォーム用に関連の ID だけを先読みする。
     *
     * categories:id / tags:id と列を絞って load することで、Resource が category_ids /
     * tag_ids（ID 配列）を出力できるようにしつつ、不要な列の取得を避ける。
     *
     * @param Request $request HTTP リクエスト
     * @param Article $article 対象記事
     */
    public function show(Request $request, Article $article): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertRead($request);

        $article = $this->loadAdminArticle->execute($article);

        return response()->json(AdminArticleResource::make($article)->resolve());
    }

    /**
     * 新規作成。本体を作ってから多対多（カテゴリ/タグ）を同期する。
     *
     * category_ids / tag_ids は articles テーブルの列ではなく中間テーブル用なので、本体の
     * 属性からは除外して create し、作成後に sync() でピボットを張る。author_id は改ざんを
     * 避けるため入力値ではなくログイン中ユーザーで固定する。
     *
     * @param ArticleRequest $request HTTP リクエスト.
     *
     * @throws Throwable 記事保存に失敗した場合.
     */
    public function store(ArticleRequest $request): JsonResponse
    {
        $attributes = $request->safe()->except(['category_ids', 'tag_ids']);
        $status = ContentStatus::from(
            is_string($attributes['status'] ?? null)
                ? $attributes['status']
                : ContentStatus::Draft->value,
        );
        $this->mcpContentOAuthScopes->assertCreate($request, $status);

        try {
            $article = $this->createAdminArticle->execute(
                $attributes,
                self::validatedIds($request, 'category_ids'),
                self::validatedIds($request, 'tag_ids'),
                AuthenticatedUser::id($request),
            );
        } catch (ArticleSlugAlreadyInUse) {
            UniqueSlugHttp::throwConflict();
        } catch (InvalidArticleTaxonomyReferences $e) {
            self::throwTaxonomyValidation($e);
        }

        return response()->json(AdminArticleResource::make($article)->resolve(), 201);
    }

    /**
     * 更新。本体属性を更新し、カテゴリ/タグは送られた ID 集合に張り替える。
     *
     * sync() は「与えた集合に一致させる」ため、外れた関連は自動で detach される。
     * author_id は作成者を保持したいので更新対象に含めない。

     *
     * @param  ArticleRequest $request HTTP リクエスト.
     * @param  Article        $article 対象記事.
     */
    public function update(ArticleRequest $request, Article $article): JsonResponse
    {
        $attributes = $request->safe()->except(['category_ids', 'tag_ids']);
        $incoming = ContentStatus::from(
            is_string($attributes['status'] ?? null)
                ? $attributes['status']
                : $article->status->value,
        );
        $this->mcpContentOAuthScopes->assertUpdate($request, $article->status, $incoming);

        try {
            $article = $this->updateAdminArticle->execute(
                $article,
                $attributes,
                self::validatedIds($request, 'category_ids'),
                self::validatedIds($request, 'tag_ids'),
                AuthenticatedUser::id($request),
            );
        } catch (ContentUpdateConflict) {
            return ApiCase::json(ContentOptimisticLock::conflictPayload(), 409);
        } catch (ArticleSlugAlreadyInUse) {
            UniqueSlugHttp::throwConflict();
        } catch (InvalidArticleTaxonomyReferences $e) {
            self::throwTaxonomyValidation($e);
        }

        return response()->json(AdminArticleResource::make($article)->resolve());
    }

    /**
     * status のみ更新。カテゴリ/タグには触れない（一覧からのクイック公開用）。
     *
     * @param  ArticleStatusRequest $request HTTP リクエスト.
     * @param  Article              $article 対象記事.
     */
    public function updateStatus(ArticleStatusRequest $request, Article $article): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertStatusChange($request);

        $status = ContentStatus::from($request->validated('status'));

        $article = $this->changeAdminArticleStatus->execute(
            $article,
            $status,
            AuthenticatedUser::id($request),
        );

        return response()->json(AdminArticleResource::make($article)->resolve());
    }

    /**
     * 削除。中間テーブル（categories/tags）は外部キーの cascade で自動的に切れる。
     *
     * @param Request $request HTTP リクエスト.
     * @param Article $article 対象記事.
     *
     * @throws Throwable 記事削除に失敗した場合.
     */
    public function destroy(Request $request, Article $article): JsonResponse
    {
        $this->mcpContentOAuthScopes->assertNotMcpOAuth($request);

        $this->deleteAdminArticle->execute(
            $article,
            AuthenticatedUser::id($request),
        );

        return response()->json(status: 204);
    }

    /**
     * 検証済みID配列を返す
     *
     * @param  ArticleRequest $request HTTP リクエスト
     * @param  string         $key     入力キー
     * @return list<int|string>
     */
    private static function validatedIds(ArticleRequest $request, string $key): array
    {
        $ids = $request->validated($key, []);

        return is_array($ids) ? array_values($ids) : [];
    }

    /**
     * 不正なカテゴリ・タグ参照をHTTP validationへ変換する
     *
     * @param  InvalidArticleTaxonomyReferences $exception Domain例外
     *
     * @throws ValidationException 常にtaxonomy validationを投げる.
     */
    private static function throwTaxonomyValidation(
        InvalidArticleTaxonomyReferences $exception,
    ): never {
        $messages = [];
        foreach ($exception->fields as $field) {
            $messages[$field] = [__('validation.exists', ['attribute' => $field])];
        }

        throw ValidationException::withMessages($messages);
    }
}
