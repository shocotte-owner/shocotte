<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\Ability;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Route as RouteFacade;
use Tests\TestCase;

/**
 * Settings APIのroute契約
 */
final class SettingsRouteContractTest extends TestCase
{
    /** URI・HTTP method・管理middlewareを固定する */
    public function test_settings_routes_keep_their_contract(): void
    {
        $public = self::route('api/settings', 'GET');
        self::assertNotContains('auth:sanctum', $public->gatherMiddleware());

        foreach ([
            ['api/admin/settings', 'GET'],
            ['api/admin/settings', 'PUT'],
            ['api/admin/settings/initialize', 'POST'],
            ['api/admin/settings/initialize/backups', 'GET'],
            ['api/admin/settings/mail/preview/password-reset', 'POST'],
            ['api/admin/settings/mail/preview/form-confirmation', 'POST'],
            ['api/admin/settings/mail/preview/email-verification', 'POST'],
            ['api/admin/settings/mail/preview/withdrawal', 'POST'],
        ] as [$uri, $method]) {
            $middleware = self::route($uri, $method)->gatherMiddleware();

            self::assertContains('auth:sanctum,mcp_content_oauth', $middleware);
            self::assertContains('backend', $middleware);
            self::assertContains('ability:'.Ability::SettingsManage->value, $middleware);
        }

        foreach ([
            ['api/admin/top-settings', 'GET'],
            ['api/admin/top-settings', 'PUT'],
        ] as [$uri, $method]) {
            $middleware = self::route($uri, $method)->gatherMiddleware();

            self::assertContains('auth:sanctum,mcp_content_oauth', $middleware);
            self::assertContains('backend', $middleware);
            self::assertContains('ability:'.Ability::TopManage->value, $middleware);
            self::assertNotContains('ability:'.Ability::SettingsManage->value, $middleware);
        }
    }

    /**
     * @param string $uri    URI
     * @param string $method HTTP method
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
