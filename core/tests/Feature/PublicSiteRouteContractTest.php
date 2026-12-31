<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Route as RouteFacade;
use Tests\TestCase;

/**
 * PublicSite APIのroute契約
 */
final class PublicSiteRouteContractTest extends TestCase
{
    /** 公開URI・HTTP methodとフォーム送信境界を固定する */
    public function test_public_site_routes_keep_their_contract(): void
    {
        foreach ([
            ['api/public/modules', 'GET'],
            ['api/public/resolve/{slug}', 'GET'],
            ['api/public/top', 'GET'],
            ['api/public/sitemap', 'GET'],
            ['api/articles', 'GET'],
            ['api/articles/{slug}', 'GET'],
            ['api/pages/{slug}', 'GET'],
            ['api/forms/{slug}', 'GET'],
            ['api/forms/{slug}', 'POST'],
        ] as [$uri, $method]) {
            $route = self::route($uri, $method);

            self::assertNotContains('auth:sanctum', $route->gatherMiddleware());
            self::assertNotContains('public.form', $route->gatherMiddleware());
        }
    }

    /**
     * 登録済み route を URI と method で取得する
     *
     * @param  string $uri    Route URI
     * @param  string $method HTTP method
     */
    private static function route(string $uri, string $method): Route
    {
        foreach (RouteFacade::getRoutes()->getRoutes() as $route) {
            if ($route->uri() === $uri && in_array($method, $route->methods(), true)) {
                return $route;
            }
        }

        self::fail("Route {$method} {$uri} was not registered.");
    }
}
