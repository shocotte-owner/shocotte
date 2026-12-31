<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Actions\CreateAdminUserAction;
use App\Domain\User\Actions\DeleteAdminUserAction;
use App\Domain\User\Actions\UpdateAdminUserAction;
use App\Domain\User\Services\UserDeletionService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\Support\ResolvesRoleIds;
use Tests\TestCase;
use Throwable;

/** 管理画面ユーザー書き込み Action */
class AdminUserWriteActionsTest extends TestCase
{
    use RefreshDatabase;
    use ResolvesRoleIds;

    private CreateAdminUserAction $create;

    private UpdateAdminUserAction $update;

    private DeleteAdminUserAction $delete;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->create = $this->app->make(CreateAdminUserAction::class);
        $this->update = $this->app->make(UpdateAdminUserAction::class);
        $this->delete = $this->app->make(DeleteAdminUserAction::class);
    }

    /**
     * 平文パスワードをハッシュしてユーザーを作成し、操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_create_persists_user_and_logs(): void
    {
        $actor = User::factory()->admin()->create();

        $user = $this->create->execute([
            'name' => 'Editor One',
            'email' => 'editor@example.com',
            'password' => 'secret-password',
            'role_id' => $this->roleId(RoleSlug::Editor),
        ], $actor->id);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'editor@example.com',
            'role' => RoleSlug::Editor->value,
        ]);
        $this->assertTrue(Hash::check('secret-password', $user->fresh()?->password ?? ''));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'user.created',
            'subject_id' => $user->id,
        ]);
    }

    /**
     * 属性を更新して操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_update_changes_user_and_logs(): void
    {
        $actor = User::factory()->admin()->create();
        $user = User::factory()->create(['name' => 'Before']);

        $updated = $this->update->execute($user, ['name' => 'After'], $actor);

        $this->assertSame('After', $updated->name);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'After']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'user.updated',
            'subject_id' => $user->id,
        ]);
    }

    /**
     * 会員を非会員ロールへ変えようとすると失敗し、DB は変わらない
     */
    public function test_update_rejects_customer_role_change(): void
    {
        $actor = User::factory()->admin()->create();
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Member',
        ]);

        try {
            $this->update->execute($user, [
                'name' => 'Member',
                'email' => $user->email,
                'role_id' => $this->roleId(RoleSlug::Admin),
            ], $actor);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('role_id', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => RoleSlug::Customer->value,
            'name' => 'Member',
        ]);
    }

    /**
     * スーパーユーザ本人が他ロールへ変えようとすると拒否する
     */
    public function test_update_rejects_superuser_role_change(): void
    {
        $user = User::factory()->superuser()->create([
            'name' => 'Target Super',
            'email' => 'target-super@example.com',
        ]);

        try {
            $this->update->execute($user, [
                'name' => 'Target Super',
                'email' => 'target-super@example.com',
                'role_id' => $this->roleId(RoleSlug::Editor),
            ], $user);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('role_id', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => RoleSlug::Admin->value,
            'email' => 'target-super@example.com',
        ]);
    }

    /**
     * 他の管理者はスーパーユーザのプロフィールを更新できない
     */
    public function test_update_rejects_other_admin_updating_superuser_profile(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create([
            'name' => 'Keep Super',
            'email' => 'keep-super-profile@example.com',
        ]);

        try {
            $this->update->execute($target, [
                'name' => 'Hacked Name',
                'email' => 'keep-super-profile@example.com',
                'role_id' => $this->roleId(RoleSlug::Admin),
            ], $actor);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('user', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'name' => 'Keep Super',
            'email' => 'keep-super-profile@example.com',
        ]);
    }

    /**
     * スーパーユーザは自分の名前を更新できる
     */
    public function test_update_allows_superuser_updating_own_name(): void
    {
        $user = User::factory()->superuser()->create([
            'name' => 'Before',
            'email' => 'super-self@example.com',
        ]);

        $updated = $this->update->execute($user, [
            'name' => 'After',
            'email' => 'super-self@example.com',
            'role_id' => $this->roleId(RoleSlug::Admin),
        ], $user);

        $this->assertSame('After', $updated->name);
    }

    /**
     * スーパーユーザは編集者へログイン不可を付けられる
     */
    public function test_update_allows_superuser_to_disable_editor_login(): void
    {
        $actor = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create([
            'email' => 'editor-login@example.com',
            'login_disabled' => false,
        ]);

        $updated = $this->update->execute($target, [
            'name' => $target->name,
            'email' => 'editor-login@example.com',
            'role_id' => $this->roleId(RoleSlug::Editor),
            'login_disabled' => true,
        ], $actor);

        $this->assertTrue($updated->login_disabled);
        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /**
     * スーパーユーザ本人へのログイン不可付与は拒否する
     */
    public function test_update_rejects_login_disable_on_superuser_target(): void
    {
        $user = User::factory()->superuser()->create([
            'email' => 'super-nodisable@example.com',
            'login_disabled' => false,
        ]);

        try {
            $this->update->execute($user, [
                'name' => $user->name,
                'email' => 'super-nodisable@example.com',
                'role_id' => $this->roleId(RoleSlug::Admin),
                'login_disabled' => true,
            ], $user);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('login_disabled', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'login_disabled' => false,
        ]);
    }

    /**
     * スーパーユーザでない管理者は会員へログイン不可を付けられる
     */
    public function test_update_allows_non_superuser_admin_disabling_customer_login(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->create([
            'email' => 'member-flag-admin@example.com',
            'role' => RoleSlug::Customer->value,
            'login_disabled' => false,
        ]);

        $updated = $this->update->execute($target, [
            'name' => $target->name,
            'email' => 'member-flag-admin@example.com',
            'role_id' => $this->roleId(RoleSlug::Customer),
            'login_disabled' => true,
        ], $actor);

        $this->assertTrue($updated->login_disabled);
        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /**
     * スーパーユーザでない管理者は編集者へログイン不可を付けられる
     */
    public function test_update_allows_non_superuser_admin_disabling_editor_login(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->editor()->create([
            'email' => 'editor-flag@example.com',
            'login_disabled' => false,
        ]);

        $updated = $this->update->execute($target, [
            'name' => $target->name,
            'email' => 'editor-flag@example.com',
            'role_id' => $this->roleId(RoleSlug::Editor),
            'login_disabled' => true,
        ], $actor);

        $this->assertTrue($updated->login_disabled);
        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /**
     * スーパーユーザでない管理者は他の管理者ロールのログイン不可を変更できない
     */
    public function test_update_rejects_non_superuser_admin_changing_admin_login_disabled(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->admin()->create([
            'email' => 'admin-flag@example.com',
            'login_disabled' => false,
        ]);

        try {
            $this->update->execute($target, [
                'name' => $target->name,
                'email' => 'admin-flag@example.com',
                'role_id' => $this->roleId(RoleSlug::Admin),
                'login_disabled' => true,
            ], $actor);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('login_disabled', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => false,
        ]);
    }

    /**
     * 管理ユーザーを会員ロールへ変更しようとすると拒否する
     */
    public function test_update_rejects_backend_user_to_customer_role(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->editor()->create([
            'email' => 'no-member-role@example.com',
        ]);

        try {
            $this->update->execute($target, [
                'name' => $target->name,
                'email' => 'no-member-role@example.com',
                'role_id' => $this->roleId(RoleSlug::Customer),
            ], $actor);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('role_id', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'role' => RoleSlug::Editor->value,
            'email' => 'no-member-role@example.com',
        ]);
    }

    /**
     * 他の管理者はスーパーユーザのパスワードを変更できない
     */
    public function test_update_rejects_other_admin_changing_superuser_password(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create([
            'email' => 'super-pw@example.com',
            'password' => Hash::make('before-password'),
        ]);

        try {
            $this->update->execute($target, [
                'name' => $target->name,
                'email' => 'super-pw@example.com',
                'role_id' => $this->roleId(RoleSlug::Admin),
                'password' => 'after-password',
            ], $actor);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('user', $e->errors());
        }

        $target->refresh();
        $this->assertTrue(Hash::check('before-password', $target->password));
    }

    /**
     * 編集者操作者は会員のログイン不可フラグを変更できる（Service 層。HTTP は ability で別途拒否）
     */
    public function test_update_allows_editor_actor_changing_customer_login_disabled(): void
    {
        $actor = User::factory()->editor()->create();
        $target = User::factory()->create([
            'email' => 'member-flag@example.com',
            'role' => RoleSlug::Customer->value,
            'login_disabled' => false,
        ]);

        $updated = $this->update->execute($target, [
            'name' => $target->name,
            'email' => 'member-flag@example.com',
            'role_id' => $this->roleId(RoleSlug::Customer),
            'login_disabled' => true,
        ], $actor);

        $this->assertTrue($updated->login_disabled);
    }

    /**
     * 平文パスワード指定時のみハッシュして更新する
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_update_changes_password_when_provided(): void
    {
        $actor = User::factory()->admin()->create();
        $user = User::factory()->create(['password' => Hash::make('before')]);

        $this->update->execute($user, ['password' => 'after-password'], $actor);

        $user->refresh();
        $this->assertTrue(Hash::check('after-password', $user->password));
    }

    /**
     * スーパーユーザの削除は拒否する
     */
    public function test_delete_rejects_superuser_target(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create([
            'email' => 'keep-super@example.com',
            'name' => 'Keep Super',
        ]);

        try {
            $this->delete->execute($target, $actor->id);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('user', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'email' => 'keep-super@example.com',
            'deleted_at' => null,
        ]);
    }

    /**
     * 操作者自身の削除は拒否する
     */
    public function test_delete_rejects_self(): void
    {
        $actor = User::factory()->editor()->create([
            'email' => 'self-actor@example.com',
        ]);

        try {
            $this->delete->execute($actor, $actor->id);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('user', $e->errors());
        }

        $this->assertDatabaseHas('users', [
            'id' => $actor->id,
            'email' => 'self-actor@example.com',
            'deleted_at' => null,
        ]);
    }

    /**
     * 削除はマスク前に user.deleted を記録し、その後マスクする
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_delete_logs_before_masking(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->editor()->create([
            'email' => 'target@example.com',
            'name' => 'Target Editor',
        ]);
        $targetId = $target->id;

        $this->delete->execute($target, $actor->id);

        $this->assertSoftDeleted('users', ['id' => $targetId]);
        $this->assertDatabaseHas('users', [
            'id' => $targetId,
            'name' => UserDeletionService::MASKED_NAME,
            'email' => 'deleted.'.$targetId.'@shocotte.invalid',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'user.deleted',
            'subject_id' => $targetId,
        ]);
    }
}
