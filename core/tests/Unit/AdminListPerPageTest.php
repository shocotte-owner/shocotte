<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\AdminListPerPage;
use Illuminate\Http\Request;
use Tests\TestCase;

/** 管理一覧 perPage クエリ */
class AdminListPerPageTest extends TestCase
{
    /** 許可された perPage をそのまま返す */
    public function test_resolve_returns_allowed_per_page(): void
    {
        $request = Request::create('/api/admin/articles', 'GET', ['perPage' => '30']);

        $this->assertSame(30, AdminListPerPage::resolve($request));
    }

    /** 不正 perPage は既定値にフォールバックする */
    public function test_resolve_falls_back_to_default_for_invalid_per_page(): void
    {
        $request = Request::create('/api/admin/articles', 'GET', ['perPage' => '99']);

        $this->assertSame(AdminListPerPage::default(), AdminListPerPage::resolve($request));
    }

    /** .env 由来の allowed / default を反映する */
    public function test_allowed_and_default_follow_config(): void
    {
        config(['shocotte.admin_list_per_page.allowed' => [5, 15, 25],
            'shocotte.admin_list_per_page.default' => 15,
        ]);

        $this->assertSame([5, 15, 25], AdminListPerPage::allowed());
        $this->assertSame(15, AdminListPerPage::default());

        $request = Request::create('/api/admin/articles', 'GET', ['perPage' => '25']);
        $this->assertSame(25, AdminListPerPage::resolve($request));

        $invalid = Request::create('/api/admin/articles', 'GET', ['perPage' => '10']);
        $this->assertSame(15, AdminListPerPage::resolve($invalid));
    }

    /** default が allowed 外のときは allowed の先頭にフォールバックする */
    public function test_default_falls_back_when_not_in_allowed(): void
    {
        config(['shocotte.admin_list_per_page.allowed' => [10, 30],
            'shocotte.admin_list_per_page.default' => 20,
        ]);

        $this->assertSame(10, AdminListPerPage::default());
    }
}
