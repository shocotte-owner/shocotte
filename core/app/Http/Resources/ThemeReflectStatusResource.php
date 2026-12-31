<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\ThemeBuild\Dto\ThemeReflectStatus;
use Illuminate\Http\Request;

/**
 * テーマ反映状態 API リソース
 *
 * @mixin ThemeReflectStatus
 */
final class ThemeReflectStatusResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ThemeReflectStatus $status */
        $status = $this->resource;

        return [
            'phase' => $status->phase->value,
            'trigger' => $status->trigger?->value,
            'operatorMessage' => trans('admin.'.$status->operatorMessageKey),
            'operatorMessageKey' => $status->operatorMessageKey,
            'failedStep' => $status->failedStep?->value,
            'output' => $status->output,
            'startedAt' => $status->startedAt,
            'finishedAt' => $status->finishedAt,
        ];
    }
}
