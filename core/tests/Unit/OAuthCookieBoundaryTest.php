<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Http\Middleware\EnsureAdminCookieAuth;
use App\Http\Middleware\EnsureShocotteFrontendRequestsAreStateful;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

/** OAuth 同意の Cookie 専用境界と stateful 判定 */
final class OAuthCookieBoundaryTest extends TestCase
{
    /** Origin が無い Cookie 同意 API でもセッション・CSRF を有効にする */
    public function test_consent_cookie_requests_are_stateful_but_bearer_requests_are_not(): void
    {
        foreach (['api/oauth/authorization', 'api/oauth/authorization/approve', 'api/oauth/authorization/deny'] as $path) {
            $request = Request::create('/'.$path);
            self::assertTrue(EnsureShocotteFrontendRequestsAreStateful::fromFrontend($request));
            $request->headers->set('Authorization', 'Bearer example');
            self::assertFalse(EnsureShocotteFrontendRequestsAreStateful::fromFrontend($request));
        }
        self::assertFalse(EnsureShocotteFrontendRequestsAreStateful::fromFrontend(Request::create('/api/public/modules')));
    }

    /** Cookie と併用しても全 Bearer を拒否し、Cookie だけなら次へ渡す */
    public function test_cookie_boundary_rejects_all_bearer_shapes_and_pat_authentication(): void
    {
        $request = Request::create('/api/oauth/authorization');
        $user = new User;
        $request->setUserResolver(static fn (): User => $user);
        $middleware = new EnsureAdminCookieAuth;
        $next = static fn (): JsonResponse => new JsonResponse(['ok' => true]);
        self::assertSame(200, $middleware->handle($request, $next)->getStatusCode());
        foreach (['token', 'header.payload.signature'] as $token) {
            $request->headers->set('Authorization', 'Bearer '.$token);
            self::assertSame(403, $middleware->handle($request, $next)->getStatusCode());
        }
        $request->headers->remove('Authorization');
        $user->withAccessToken(new PersonalAccessToken);
        self::assertSame(403, $middleware->handle($request, $next)->getStatusCode());
    }
}
