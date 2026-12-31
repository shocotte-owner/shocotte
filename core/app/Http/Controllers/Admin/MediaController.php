<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Media\Actions\DeleteMediaAction;
use App\Domain\Media\Actions\PaginateAdminMediaAction;
use App\Domain\Media\Actions\StoreMediaAction;
use App\Domain\Media\Dto\AdminMediaListCriteria;
use App\Domain\Media\Dto\StoreMediaInput;
use App\Domain\Media\Exceptions\MediaDuplicateConflict;
use App\Domain\Media\Exceptions\MediaOverwriteTargetInvalid;
use App\Http\Requests\MediaUploadRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Support\AdminListPerPage;
use App\Support\AdminListQuery;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use App\Support\MediaUploadPolicy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Throwable;

/**
 * 管理: メディア（JSON）。許可は ability:media.manage
 */
readonly class MediaController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminMediaAction $paginateAdminMedia メディア一覧
     * @param  StoreMediaAction         $storeMedia         メディアアップロード
     * @param  DeleteMediaAction        $deleteMedia        メディア削除
     */
    public function __construct(
        private PaginateAdminMediaAction $paginateAdminMedia,
        private StoreMediaAction $storeMedia,
        private DeleteMediaAction $deleteMedia,
    ) {}

    /**
     * 一覧（ページネーション）。利用中フラグを付与する
     *
     * @param  Request $request HTTP リクエスト
     */
    public function index(Request $request): JsonResponse
    {
        $media = $this->paginateAdminMedia->execute(
            self::listCriteria($request),
            AdminListPerPage::resolve($request),
        );

        return ApiCase::json($media);
    }

    /**
     * upload 許可 MIME とサイズ上限（管理 UI 用）
     */
    public function uploadPolicy(): JsonResponse
    {
        return ApiCase::json(MediaUploadPolicy::wirePayload());
    }

    /**
     * 画像アップロード（単一 file または複数 files）
     *
     * @param  MediaUploadRequest $request HTTP リクエスト
     *
     * @throws Throwable メディア作成が失敗した場合.
     */
    public function store(MediaUploadRequest $request): JsonResponse
    {
        $actorId = AuthenticatedUser::id($request);
        $files = $request->file('files');

        if (is_array($files) && $files !== []) {
            return $this->storeMultipleFiles($files, $actorId, $request);
        }

        $file = $request->file('file');
        if (! $file instanceof UploadedFile) {
            return response()->json([
                'message' => 'No valid file uploaded.',
                'errors' => ['file' => ['No valid file uploaded.']],
            ], 422);
        }

        $result = $this->tryStoreUploadedFileAsResource($file, $actorId, $request);
        if ($result instanceof JsonResponse) {
            return $result;
        }

        return response()->json($result, 201);
    }

    /**
     * 複数 files を保存する
     *
     * @param  array<int, mixed>  $files   アップロード配列
     * @param  integer            $actorId 操作者
     * @param  MediaUploadRequest $request HTTP リクエスト
     *
     * @throws Throwable メディア作成が失敗した場合.
     */
    private function storeMultipleFiles(
        array $files,
        int $actorId,
        MediaUploadRequest $request,
    ): JsonResponse {
        $items = [];
        foreach ($files as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }

            $result = $this->tryStoreUploadedFileAsResource($file, $actorId, $request);
            if ($result instanceof JsonResponse) {
                return $result;
            }

            $items[] = $result;
        }

        if ($items === []) {
            return response()->json([
                'message' => 'No valid files uploaded.',
                'errors' => ['files' => ['No valid files uploaded.']],
            ], 422);
        }

        return response()->json(['items' => $items], 201);
    }

    /**
     * 1 件保存して Resource 配列を返す。Domain 例外時は JSON 応答
     *
     * @param  UploadedFile       $file    アップロードファイル
     * @param  integer            $actorId 操作者
     * @param  MediaUploadRequest $request HTTP リクエスト
     * @return array<string, mixed>|JsonResponse
     *
     * @throws Throwable メディア作成が失敗した場合.
     */
    private function tryStoreUploadedFileAsResource(
        UploadedFile $file,
        int $actorId,
        MediaUploadRequest $request,
    ): array|JsonResponse {
        try {
            return MediaResource::make(
                $this->storeUploadedFile($file, $actorId, $request),
            )->resolve();
        } catch (MediaDuplicateConflict $conflict) {
            return $this->duplicateConflictResponse($conflict);
        } catch (MediaOverwriteTargetInvalid $exception) {
            return $this->overwriteTargetInvalidResponse($exception);
        }
    }

    /**
     * 削除。DB レコードを消す（実ファイルの物理削除は現状行わない）
     *
     * @param  Request $request HTTP リクエスト
     * @param  Media   $media   対象メディア
     *
     * @throws Throwable メディア削除が失敗した場合.
     */
    public function destroy(Request $request, Media $media): JsonResponse
    {
        $this->deleteMedia->execute($media, AuthenticatedUser::id($request));

        return response()->json(status: 204);
    }

    /**
     * UploadedFile 1 件を保存する
     *
     * @param  UploadedFile       $file    アップロードファイル
     * @param  integer            $actorId 操作者
     * @param  MediaUploadRequest $request HTTP リクエスト
     *
     * @throws Throwable                   保存処理が失敗した場合.
     * @throws MediaDuplicateConflict      重複検知時.
     * @throws MediaOverwriteTargetInvalid Overwrite 先が不正な場合.
     */
    private function storeUploadedFile(
        UploadedFile $file,
        int $actorId,
        MediaUploadRequest $request,
    ): Media {
        $localPath = $file->getRealPath();
        if ($localPath === false) {
            abort(422, __('admin.errors.media_unable_to_read_upload'));
        }

        return $this->storeMedia->execute(new StoreMediaInput(
            localPath: $localPath,
            originalName: $file->getClientOriginalName(),
            mimeType: $file->getMimeType() ?: null,
            size: (int) $file->getSize(),
            actorId: $actorId,
            duplicateAction: $request->input('duplicateAction'),
            overwriteMediaId: $request->integer('overwriteMediaId') ?: null,
        ));
    }

    /**
     * 重複検知時の 409 応答
     *
     * @param  MediaDuplicateConflict $conflict 重複例外
     */
    private function duplicateConflictResponse(MediaDuplicateConflict $conflict): JsonResponse
    {
        return ApiCase::json([
            'message' => 'Duplicate media detected.',
            'duplicateOf' => MediaResource::make($conflict->duplicateOf)->resolve(),
            'matchType' => $conflict->matchType,
        ], 409);
    }

    /**
     * overwrite 先不正時の 422 応答
     *
     * @param MediaOverwriteTargetInvalid $exception Domain 例外
     */
    private function overwriteTargetInvalidResponse(
        MediaOverwriteTargetInvalid $exception,
    ): JsonResponse {
        return response()->json([
            'message' => $exception->getMessage(),
            'errors' => [
                'overwriteMediaId' => [$exception->getMessage()],
            ],
        ], 422);
    }

    /**
     * HTTPクエリをメディア一覧条件へ変換する
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function listCriteria(Request $request): AdminMediaListCriteria
    {
        return new AdminMediaListCriteria(
            q: AdminListQuery::text($request, 'q'),
            mime: AdminListQuery::text($request, 'mime'),
            sort: AdminListQuery::text($request, 'sort') ?? 'created_at',
            dir: AdminListQuery::dir($request) ?? 'desc',
        );
    }
}
