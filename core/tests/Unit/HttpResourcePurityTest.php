<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\User\Dto\UserResourceResult;
use App\Enums\RoleSlug;
use App\Http\Resources\MemberLoginResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * HTTP Resource が計算済み状態だけを整形することを固定する
 */
final class HttpResourcePurityTest extends TestCase
{
    /** UserResource はモデルやリクエストから業務状態を再計算しない */
    public function test_user_resource_uses_precomputed_result(): void
    {
        $user = User::factory()->make([
            'role' => RoleSlug::Admin->value,
            'admin_locale' => 'ja',
        ]);
        $request = Request::create('/api/auth/me');
        $request->setUserResolver(static fn () => $user);

        $payload = UserResource::make(new UserResourceResult(
            user: $user,
            canAccessBackend: false,
            isAdminRole: false,
            resolvedAdminLocale: 'en',
            memberStatePayload: [
                'member_registration_legal_reconsent_required' => true,
            ],
        ))->resolve($request);

        self::assertFalse($payload['canAccessBackend']);
        self::assertFalse($payload['isAdminRole']);
        self::assertSame('en', $payload['resolvedAdminLocale']);
        self::assertTrue($payload['memberRegistrationLegalReconsentRequired']);
    }

    /** MemberLoginResource は Result の locale と会員状態をそのまま整形する */
    public function test_member_login_resource_uses_precomputed_result(): void
    {
        $user = User::factory()->make([
            'role' => RoleSlug::Customer->value,
            'admin_locale' => null,
        ]);
        $request = Request::create('/api/member/login');

        $payload = MemberLoginResource::make(new MemberProfileResult(
            user: $user,
            reconsentRequired: true,
            mandatedVersion: null,
            canAccessBackend: false,
            resolvedAdminLocale: 'en',
            memberStatePayload: [
                'member_registration_legal_reconsent_required' => true,
                'member_registration_legal_mandated_version' => [
                    'id' => 10,
                    'privacy_html' => '<p>Privacy</p>',
                    'terms_html' => '<p>Terms</p>',
                ],
            ],
        ))->resolve($request);

        self::assertFalse($payload['canAccessBackend']);
        self::assertSame('en', $payload['resolvedAdminLocale']);
        self::assertSame(10, $payload['memberRegistrationLegalMandatedVersion']['id']);
    }
}
