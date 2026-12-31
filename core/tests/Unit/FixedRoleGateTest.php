<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Gates\FixedRoleGate;
use App\Domain\Authorization\Services\AbilityGrantEvaluator;
use App\Enums\Ability;
use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Tests\TestCase;

/**
 * FixedRoleGate: roles.slug（role_id）前提の 3 ロール固定マッピング
 */
class FixedRoleGateTest extends TestCase
{
    private FixedRoleGate $gate;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->gate = new FixedRoleGate($this->app->make(AbilityGrantEvaluator::class));
    }

    /**
     * assignedRole 付きの User を組み立てる
     *
     * @param  string  $slug             Role slug
     * @param  boolean $canAccessBackend Whether the role may access the backend
     */
    private function userWithAssignedRole(string $slug, bool $canAccessBackend = false): User
    {
        $role = new Role;
        $role->slug = $slug;
        $role->can_access_backend = $canAccessBackend;

        $user = new User;
        $user->role_id = 1;
        $user->setRelation('assignedRole', $role);

        return $user;
    }

    /** 管理者はすべての ability を持つ */
    public function test_admin_has_all_abilities(): void
    {
        $user = $this->userWithAssignedRole(RoleSlug::Admin->value, true);

        $this->assertSame(Ability::slugValues(), $this->gate->abilitiesFor($user));
        $this->assertTrue($this->gate->can($user, Ability::SettingsManage->value));
        $this->assertTrue($this->gate->can($user, Ability::UsersManage->value));
        $this->assertTrue($this->gate->can($user, Ability::UsersCreate->value));
    }

    /** 編集者は記事周辺のみで、設定やユーザーは不可 */
    public function test_editor_limited_to_content_abilities(): void
    {
        $user = $this->userWithAssignedRole(RoleSlug::Editor->value, true);

        $this->assertTrue($this->gate->can($user, Ability::ArticlesManage->value));
        $this->assertTrue($this->gate->can($user, Ability::PagesManage->value));
        $this->assertTrue($this->gate->can($user, Ability::TopManage->value));
        $this->assertTrue($this->gate->can($user, Ability::MediaManage->value));
        $this->assertFalse($this->gate->can($user, Ability::SettingsManage->value));
        $this->assertFalse($this->gate->can($user, Ability::UsersManage->value));
        $this->assertFalse($this->gate->can($user, Ability::UsersCreate->value));
        $this->assertFalse($this->gate->can($user, Ability::AuditView->value));
    }

    /** カスタマーは管理 ability を一切持たない */
    public function test_customer_has_no_admin_abilities(): void
    {
        $user = $this->userWithAssignedRole(RoleSlug::Customer->value, false);

        $this->assertSame([], $this->gate->abilitiesFor($user));
        $this->assertFalse($this->gate->can($user, Ability::ArticlesManage->value));
    }

    /** RoleSlug 以外の slug は ability 空（否定） */
    public function test_unknown_role_slug_has_no_abilities(): void
    {
        $user = $this->userWithAssignedRole('custom-ops', true);

        $this->assertSame([], $this->gate->abilitiesFor($user));
        $this->assertFalse($this->gate->can($user, Ability::ArticlesManage->value));
    }

    /** role_id 未設定は空（文字列 role だけでは通さない） */
    public function test_string_role_without_assigned_role_has_no_abilities(): void
    {
        $user = new User;
        $user->role = RoleSlug::Admin->value;

        $this->assertSame([], $this->gate->abilitiesFor($user));
        $this->assertFalse($this->gate->can($user, Ability::UsersManage->value));
    }

    /** 未ログインは空 */
    public function test_guest_has_no_abilities(): void
    {
        $this->assertSame([], $this->gate->abilitiesFor(null));
        $this->assertFalse($this->gate->can(null, Ability::ArticlesManage->value));
    }
}
