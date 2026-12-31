<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\ThemeBuild\Dto\ThemeBuildResult;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * テーマビルド結果 API リソース
 *
 * @mixin ThemeBuildResult
 */
final class ThemeBuildResultResource extends JsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ThemeBuildResult $result */
        $result = $this->resource;

        return [
            'success' => $result->success,
            'exitCode' => $result->exitCode,
            'output' => $result->output,
            'restarted' => $result->restarted,
            'restartMessage' => $result->restartMessage,
        ];
    }
}
