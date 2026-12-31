<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\ThemeImport\Actions\RunThemeImportAction;
use App\Domain\ThemeImport\Exceptions\ThemeImportNotConfigured;
use App\Http\Requests\ThemeImportRequest;
use App\Http\Resources\ThemeImportResultResource;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * 管理: テーマ HTML 取り込み
 */
readonly class ThemeImportController
{
    /**
     * @param  RunThemeImportAction $import 取り込み実行
     */
    public function __construct(private RunThemeImportAction $import) {}

    /**
     * 部品 HTML からテーマパッケージを生成する
     *
     * @param  ThemeImportRequest $request 取り込みリクエスト
     */
    public function store(ThemeImportRequest $request): JsonResponse
    {
        /** @var list<UploadedFile> $parts */
        $parts = $request->file('parts', []);

        try {
            $result = $this->import->execute(
                slug: $request->validated('slug'),
                name: $request->validated('name'),
                description: $request->validated('description'),
                parts: $parts,
                declaredPaths: $request->declaredPartPaths(),
                actorId: AuthenticatedUser::id($request),
            );
        } catch (ThemeImportNotConfigured $exception) {
            throw new UnprocessableEntityHttpException($exception->getMessage(), $exception);
        }

        return ApiCase::json(
            (new ThemeImportResultResource($result))->resolve(),
            $result->success ? 200 : 422,
        );
    }
}
