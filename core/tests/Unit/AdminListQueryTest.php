<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\AdminListQuery;
use Illuminate\Http\Request;
use Tests\TestCase;

/** {@see AdminListQuery} */
final class AdminListQueryTest extends TestCase
{
    /** 空白のみの文字列は null */
    public function test_text_returns_null_for_blank(): void
    {
        $request = Request::create('/admin', 'GET', ['q' => '  ']);

        $this->assertNull(AdminListQuery::text($request, 'q'));
    }

    /** 文字列クエリを trim して返す */
    public function test_text_trims_value(): void
    {
        $request = Request::create('/admin', 'GET', ['q' => ' hero ']);

        $this->assertSame('hero', AdminListQuery::text($request, 'q'));
    }

    /** 正の整数のみ返す */
    public function test_positive_int_rejects_zero_and_non_numeric(): void
    {
        $this->assertNull(AdminListQuery::positiveInt(
            Request::create('/admin', 'GET', ['causer' => '0']),
            'causer',
        ));
        $this->assertNull(AdminListQuery::positiveInt(
            Request::create('/admin', 'GET', ['causer' => 'abc']),
            'causer',
        ));
        $this->assertSame(3, AdminListQuery::positiveInt(
            Request::create('/admin', 'GET', ['causer' => '3']),
            'causer',
        ));
    }

    /** dir は asc/desc のみ */
    public function test_dir_accepts_only_asc_desc(): void
    {
        $this->assertSame('asc', AdminListQuery::dir(
            Request::create('/admin', 'GET', ['dir' => 'asc']),
        ));
        $this->assertNull(AdminListQuery::dir(
            Request::create('/admin', 'GET', ['dir' => 'sideways']),
        ));
    }

    /** flag は 1 / true のみ true */
    public function test_flag_accepts_only_truthy_tokens(): void
    {
        $this->assertTrue(AdminListQuery::flag(
            Request::create('/admin', 'GET', ['guestOnly' => '1']),
            'guestOnly',
        ));
        $this->assertTrue(AdminListQuery::flag(
            Request::create('/admin', 'GET', ['guestOnly' => 'true']),
            'guestOnly',
        ));
        $this->assertFalse(AdminListQuery::flag(
            Request::create('/admin', 'GET', ['guestOnly' => '0']),
            'guestOnly',
        ));
        $this->assertFalse(AdminListQuery::flag(
            Request::create('/admin', 'GET', []),
            'guestOnly',
        ));
    }
}
