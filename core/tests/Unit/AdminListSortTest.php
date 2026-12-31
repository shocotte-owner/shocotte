<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\AdminListSort;
use Tests\TestCase;

/** {@see AdminListSort} */
final class AdminListSortTest extends TestCase
{
    /** 許可列と方向をそのまま返す */
    public function test_resolve_accepts_whitelist_values(): void
    {
        $this->assertSame(
            ['email', 'asc'],
            AdminListSort::resolve('email', 'asc', ['name', 'email'], 'name', 'asc'),
        );
        $this->assertSame(
            ['page_type', 'asc'],
            AdminListSort::resolve('pageType', 'asc', ['page_type', 'title'], 'updated_at', 'desc'),
        );
    }

    /** 不正値はデフォルトへフォールバックする */
    public function test_resolve_falls_back_for_invalid_values(): void
    {
        $this->assertSame(
            ['created_at', 'desc'],
            AdminListSort::resolve('nope', 'sideways', ['created_at', 'name'], 'created_at', 'desc'),
        );
    }

    /** snake の sort は許可列と一致しても既定へ落とす */
    public function test_resolve_ignores_snake_sort_and_uses_default(): void
    {
        $this->assertSame(
            ['updated_at', 'desc'],
            AdminListSort::resolve('page_type', 'asc', ['page_type', 'title'], 'updated_at', 'desc'),
        );
    }

    /** sort 未指定でも dir は解決する */
    public function test_resolve_applies_dir_when_sort_is_null(): void
    {
        $this->assertSame(
            ['created_at', 'asc'],
            AdminListSort::resolve(null, 'asc', ['created_at'], 'created_at', 'desc'),
        );
    }
}
