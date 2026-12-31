<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Locale\Enums\PublicLocaleHeader;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/** {@see ResolveVisitorLocaleAction} */
final class ResolveVisitorLocaleActionTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 ON 時はヘッダの訪問者 locale を返す */
    public function test_execute_resolves_visitor_locale_from_request(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET');
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'en');

        $locale = $this->app->make(ResolveVisitorLocaleAction::class)->execute($request);

        self::assertSame('en', $locale);
    }

    /** ヒントが無いときは主言語（既定 ja） */
    public function test_execute_falls_back_to_primary_without_visitor_hint(): void
    {
        $request = Request::create('/api/public/i18n', 'GET');

        $locale = $this->app->make(ResolveVisitorLocaleAction::class)->execute($request);

        self::assertSame('ja', $locale);
    }
}
