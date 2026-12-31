<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Page\Dto\NotFoundPagePublicResult;
use Illuminate\Http\Request;

/**
 * 公開: 404 専用ページ
 *
 * @mixin NotFoundPagePublicResult
 */
class PublicNotFoundPageResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var NotFoundPagePublicResult $result */
        $result = $this->resource;

        return [
            'title' => $result->title,
            'body' => $result->body,
        ];
    }
}
