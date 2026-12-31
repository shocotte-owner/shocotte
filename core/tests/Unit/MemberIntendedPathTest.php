<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Services\MemberIntendedPath;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * 会員登録前の戻り先セッション
 */
final class MemberIntendedPathTest extends TestCase
{
    /** 同一サイト path を覚え、取り出すと消える */
    public function test_remembers_then_pulls_same_site_path(): void
    {
        $request = Request::create('/api/member/register', 'POST');
        $request->setLaravelSession($this->app->make('session.store'));
        $intended = new MemberIntendedPath;

        $intended->remember('/shop/checkout', $request);
        $this->assertSame('/shop/checkout', $request->session()->get(MemberIntendedPath::SESSION_KEY));
        $this->assertSame('/shop/checkout', $intended->pull($request));
        $this->assertFalse($request->session()->has(MemberIntendedPath::SESSION_KEY));
    }

    /** 外部 URL と会員ゲスト画面は残さない */
    public function test_ignores_external_and_guest_auth_paths(): void
    {
        $request = Request::create('/api/member/register', 'POST');
        $request->setLaravelSession($this->app->make('session.store'));
        $intended = new MemberIntendedPath;

        $intended->remember('https://attacker.example/phishing', $request);
        $this->assertFalse($request->session()->has(MemberIntendedPath::SESSION_KEY));

        $intended->remember('/member/login', $request);
        $this->assertFalse($request->session()->has(MemberIntendedPath::SESSION_KEY));

        $intended->remember('/member/register?redirect=/shop/checkout', $request);
        $this->assertFalse($request->session()->has(MemberIntendedPath::SESSION_KEY));
    }

    /** 戻り先が無い登録では以前の登録の戻り先を残さない */
    public function test_clears_previous_intended_path_when_new_registration_has_no_destination(): void
    {
        $request = Request::create('/api/member/register', 'POST');
        $request->setLaravelSession($this->app->make('session.store'));
        $intended = new MemberIntendedPath;
        $intended->remember('/shop/order-complete/documents/receipt', $request);
        $this->assertSame('/shop/order-complete/documents/receipt', $intended->pull($request));
        $intended->remember('/articles?page=2', $request);
        $intended->remember(null, $request);
        $this->assertNull($intended->pull($request));
    }
}
