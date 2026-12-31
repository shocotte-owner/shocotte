<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\User\Services\UserDeletionService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * ユーザー無効化（Soft Delete + PII マスク）の契約
 */
class UserDeletionTest extends TestCase
{
    use RefreshDatabase;

    /** スーパーユーザは削除できない */
    public function test_admin_destroy_rejects_superuser_target(): void
    {
        $admin = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create([
            'email' => 'keep-super@example.com',
        ]);
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/admin/users/'.$target->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'email' => 'keep-super@example.com',
            'deleted_at' => null,
        ]);
    }

    /** スーパーユーザでない管理者は削除できる */
    public function test_admin_destroy_allows_non_superuser_admin_target(): void
    {
        $admin = User::factory()->admin()->create();
        $target = User::factory()->admin()->create([
            'email' => 'other-admin@example.com',
        ]);
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/admin/users/'.$target->id)->assertNoContent();

        $this->assertSoftDeleted('users', ['id' => $target->id]);
    }

    /** 管理 API 削除は soft delete + マスク */
    public function test_admin_destroy_soft_deletes_and_masks_user(): void
    {
        $admin = User::factory()->admin()->create();
        $target = User::factory()->editor()->create([
            'email' => 'target-editor@example.com',
        ]);
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/admin/users/'.$target->id)->assertNoContent();

        $this->assertSoftDeleted('users', ['id' => $target->id]);
        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'name' => UserDeletionService::MASKED_NAME,
            'email' => 'deleted.'.$target->id.'@shocotte.invalid',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'user.deleted',
            'subject_id' => $target->id,
        ]);
    }

    /** 削除後は同じ email で再登録できる */
    public function test_deleted_user_email_can_be_reused(): void
    {
        $admin = User::factory()->admin()->create();
        $target = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'reuse@example.com',
        ]);
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/admin/users/'.$target->id)->assertNoContent();

        // 管理セッションを終了してから会員登録（会員と管理の排他）
        $this->app['auth']->forgetGuards();
        $this->flushSession();

        (new SettingWriteService)->ensureRegisteredKeysExist();
        $this->disableMemberEmailVerification();

        $this->postJson('/api/member/register', [
            'email' => 'reuse@example.com',
            'password' => 'password123',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'reuse@example.com');
    }

    /** 削除後はログイン不可 */
    public function test_deleted_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'gone@example.com',
        ]);

        app(UserDeletionService::class)->deactivate($user);

        $this->postJson('/api/member/login', [
            'email' => 'gone@example.com',
            'password' => 'password',
        ])->assertUnprocessable();
    }

    /** デフォルト一覧は削除済みを含まない */
    public function test_users_index_excludes_deleted_by_default(): void
    {
        $admin = User::factory()->admin()->create();
        $active = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $deleted = User::factory()->create(['role' => RoleSlug::Customer->value]);
        app(UserDeletionService::class)->deactivate($deleted);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/users/customers')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertContains($active->id, $ids);
        $this->assertNotContains($deleted->id, $ids);
    }

    /** includeDeleted=1 で削除済みを含む */
    public function test_users_index_can_include_deleted(): void
    {
        $admin = User::factory()->admin()->create();
        $deleted = User::factory()->create(['role' => RoleSlug::Customer->value]);
        app(UserDeletionService::class)->deactivate($deleted);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/users/customers?includeDeleted=1')->assertOk();
        $row = collect($response->json('data'))->firstWhere('id', $deleted->id);

        $this->assertNotNull($row);
        $this->assertSame(UserDeletionService::MASKED_NAME, $row['name']);
        $this->assertNotNull($row['deletedAt']);
    }

    /** 削除済みユーザーは更新不可（404） */
    public function test_deleted_user_cannot_be_updated(): void
    {
        $admin = User::factory()->admin()->create();
        $target = User::factory()->editor()->create();
        app(UserDeletionService::class)->deactivate($target);

        Sanctum::actingAs($admin);

        $this->putJson('/api/admin/users/'.$target->id, [
            'email' => 'renamed@example.com',
            'role' => RoleSlug::Editor->value,
        ])->assertNotFound();
    }
}
