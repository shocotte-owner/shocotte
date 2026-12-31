<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\ContentStatus;
use App\Support\AdminContentListQuery;
use Illuminate\Http\Request;
use Tests\TestCase;

/** {@see AdminContentListQuery} の Criteria 組み立て */
final class AdminContentListQueryTest extends TestCase
{
    /** q / status / sort / dir を Criteria に載せる */
    public function test_criteria_maps_query_params(): void
    {
        $request = Request::create('/api/admin/articles', 'GET', [
            'q' => ' hello ',
            'status' => 'published',
            'sort' => 'title',
            'dir' => 'asc',
        ]);

        $criteria = AdminContentListQuery::criteria($request);

        $this->assertSame('hello', $criteria->query);
        $this->assertSame(ContentStatus::Published, $criteria->status);
        $this->assertSame('title', $criteria->sort);
        $this->assertSame('asc', $criteria->dir);
    }

    /** 不正 status は null */
    public function test_criteria_ignores_invalid_status(): void
    {
        $request = Request::create('/api/admin/articles', 'GET', [
            'status' => 'nope',
        ]);

        $criteria = AdminContentListQuery::criteria($request);

        $this->assertNull($criteria->status);
    }
}
