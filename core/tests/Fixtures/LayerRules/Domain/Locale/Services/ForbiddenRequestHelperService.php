<?php

declare(strict_types=1);

namespace Tests\Fixtures\LayerRules\Domain\Locale\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Request as RequestFacade;

/**
 * Domain の request() / Request Facade 検出用 fixture
 */
final class ForbiddenRequestHelperService
{
    /** request() と Facade を使う */
    public function bad(): mixed
    {
        $fromHelper = request();
        $fromFacade = RequestFacade::ip();

        return [$fromHelper, $fromFacade];
    }

    /**
     * 引数の Request 利用は許可される対照
     *
     * @param Request $request HTTP リクエスト
     */
    public function ok(Request $request): ?string
    {
        return $request->ip();
    }
}
