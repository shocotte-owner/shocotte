<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\ThemeImport\Dto\ThemeImportResult;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * テーマ HTML 取り込み結果 API リソース
 *
 * @mixin ThemeImportResult
 */
final class ThemeImportResultResource extends JsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ThemeImportResult $result */
        $result = $this->resource;

        return [
            'success' => $result->success,
            'exitCode' => $result->exitCode,
            'output' => $result->output,
            'violations' => $result->violations,
            'writtenPaths' => $result->lists->writtenPaths,
            'fallbackPages' => $result->lists->fallbackPages,
            'warnings' => $result->lists->warnings,
            'reflectRequested' => $result->reflectRequested,
        ];
    }
}
