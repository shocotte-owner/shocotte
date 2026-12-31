<?php

declare(strict_types=1);

namespace App\Support;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Enums\ContentStatus;
use Illuminate\Http\Request;

/** 管理コンテンツ一覧の GET クエリを Criteria へ変換する */
final class AdminContentListQuery
{
    /**
     * HTTPクエリを記事・固定ページ共通の一覧条件へ変換する
     *
     * @param  Request $request HTTP リクエスト
     */
    public static function criteria(Request $request): AdminContentListCriteria
    {
        $rawStatus = $request->query('status');

        return new AdminContentListCriteria(
            query: AdminListQuery::text($request, 'q'),
            status: is_string($rawStatus) ? ContentStatus::tryFrom($rawStatus) : null,
            sort: AdminListQuery::text($request, 'sort'),
            dir: AdminListQuery::dir($request),
        );
    }
}
