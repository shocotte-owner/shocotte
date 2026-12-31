<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Models\User;
use App\Support\AuthenticatedUser;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

/** {@see AuthenticatedUser} */
final class AuthenticatedUserTest extends TestCase
{
    /** 認証済みなら ID を返す */
    public function test_id_returns_authenticated_user_id(): void
    {
        $user = User::factory()->make(['id' => 12]);
        $request = Request::create('/admin');
        $request->setUserResolver(static fn (): User => $user);

        $this->assertSame(12, AuthenticatedUser::id($request));
    }

    /** 未認証は 401 */
    public function test_require_aborts_when_unauthenticated(): void
    {
        $request = Request::create('/admin');
        $request->setUserResolver(static fn (): null => null);

        try {
            AuthenticatedUser::require($request);
            $this->fail('Expected HttpException');
        } catch (HttpException $exception) {
            $this->assertSame(401, $exception->getStatusCode());
        }
    }
}
