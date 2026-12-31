<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * オプションモジュール rbac 無効時のユーザーロール割当 API
 */
final class RbacUserRoleAssignmentOffApiTest extends TestCase
{
    use RefreshDatabase;

    /** rbac 無効時は割当ルートが無い（404） */
    public function test_assignment_route_missing_when_rbac_disabled(): void
    {
        $target = User::factory()->editor()->create();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/rbac/users/'.$target->id.'/role', [
            'roleId' => 1,
        ])->assertNotFound();
    }

    /** rbac 無効時は割当候補ルートが無い（404） */
    public function test_assignable_roles_route_missing_when_rbac_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/rbac/assignable-roles')->assertNotFound();
    }
}
