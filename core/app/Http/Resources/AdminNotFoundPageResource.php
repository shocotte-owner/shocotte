<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Page\Dto\NotFoundPageAdminResult;
use Illuminate\Http\Request;

/**
 * 管理: 404 専用ページ
 *
 * @mixin NotFoundPageAdminResult
 */
class AdminNotFoundPageResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var NotFoundPageAdminResult $result */
        $result = $this->resource;

        return [
            'registered' => $result->registered,
            'title' => $this->translatableWireValue($result->title),
            'body' => $this->translatableWireValue($result->body),
        ];
    }
}
