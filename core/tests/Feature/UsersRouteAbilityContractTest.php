<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\Ability;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Route as RouteFacade;
use Tests\TestCase;

/**
 * ユーザー管理 API の ability middleware 契約
 */
final class UsersRouteAbilityContractTest extends TestCase
{
    /** 一覧・参照は users.manage、CRUD 変更はサブ */
    public function test_users_routes_use_parent_and_sub_abilities(): void
    {
        foreach ([
            ['api/admin/users/backend', 'GET', Ability::UsersManage],
            ['api/admin/users/customers', 'GET', Ability::UsersManage],
            ['api/admin/users/{user}', 'GET', Ability::UsersManage],
            ['api/admin/users', 'POST', Ability::UsersCreate],
            ['api/admin/users/{user}', 'PUT', Ability::UsersUpdate],
            ['api/admin/users/{user}', 'PATCH', Ability::UsersUpdate],
            ['api/admin/users/{user}', 'DELETE', Ability::UsersDelete],
        ] as [$uri, $method, $ability]) {
            $middleware = self::route($uri, $method)->gatherMiddleware();

            self::assertContains('auth:sanctum,mcp_content_oauth', $middleware);
            self::assertContains('backend', $middleware);
            self::assertContains('ability:'.$ability->value, $middleware);
        }

        $post = self::route('api/admin/users', 'POST')->gatherMiddleware();
        self::assertNotContains('ability:'.Ability::UsersManage->value, $post);
        self::assertContains('ability:'.Ability::UsersCreate->value, $post);

        self::assertNull(self::findRoute('api/admin/users', 'GET'));
    }

    /**
     * @param string $uri    URI
     * @param string $method HTTP method
     */
    private static function route(string $uri, string $method): Route
    {
        $route = self::findRoute($uri, $method);
        if ($route === null) {
            self::fail("Route {$method} {$uri} was not registered.");
        }

        return $route;
    }

    /**
     * @param string $uri    URI
     * @param string $method HTTP method
     */
    private static function findRoute(string $uri, string $method): ?Route
    {
        foreach (RouteFacade::getRoutes()->getRoutes() as $route) {
            if ($route->uri() === $uri && in_array($method, $route->methods(), true)) {
                return $route;
            }
        }

        return null;
    }
}
