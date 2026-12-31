<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理画面ユーザー一覧の filter / sort 契約 */
class AdminUserListFilterTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->admin()->create());
    }

    /** 会員一覧は q で name / email を部分一致検索する */
    public function test_customers_index_filters_by_q(): void
    {
        $match = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Alice',
            'email' => 'alice@example.com',
        ]);
        User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Bob',
            'email' => 'bob@example.com',
        ]);

        $response = $this->getJson('/api/admin/users/customers?q=alice')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** 管理ユーザー一覧は sort / dir で並び替える */
    public function test_backend_index_sorts_by_name_desc(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create(['name' => 'Site Admin']));
        $alpha = User::factory()->editor()->create(['name' => 'Alpha']);
        $zulu = User::factory()->admin()->create(['name' => 'Zulu']);

        $response = $this->getJson('/api/admin/users/backend?sort=name&dir=desc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $zuluPos = array_search($zulu->id, $ids, true);
        $alphaPos = array_search($alpha->id, $ids, true);

        $this->assertNotFalse($zuluPos);
        $this->assertNotFalse($alphaPos);
        $this->assertLessThan($alphaPos, $zuluPos);
    }

    /** 管理ユーザー一覧は ID で新しい順／古い順に並び替える */
    public function test_backend_index_sorts_by_id(): void
    {
        $older = User::factory()->editor()->create();
        $newer = User::factory()->admin()->create();

        $newestIds = collect(
            $this->getJson('/api/admin/users/backend?sort=id&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $oldestIds = collect(
            $this->getJson('/api/admin/users/backend?sort=id&dir=asc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();

        $newestOlderPos = array_search($older->id, $newestIds, true);
        $newestNewerPos = array_search($newer->id, $newestIds, true);
        $oldestOlderPos = array_search($older->id, $oldestIds, true);
        $oldestNewerPos = array_search($newer->id, $oldestIds, true);

        $this->assertNotFalse($newestOlderPos);
        $this->assertNotFalse($newestNewerPos);
        $this->assertNotFalse($oldestOlderPos);
        $this->assertNotFalse($oldestNewerPos);
        $this->assertLessThan($newestOlderPos, $newestNewerPos);
        $this->assertLessThan($oldestNewerPos, $oldestOlderPos);
    }

    /** 管理ユーザー一覧は不正 sort をデフォルト順にフォールバックする */
    public function test_backend_index_ignores_invalid_sort(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create(['name' => 'Z Setup']));
        $older = User::factory()->editor()->create(['name' => 'A Older']);
        $newer = User::factory()->admin()->create(['name' => 'M Middle']);

        $response = $this->getJson('/api/admin/users/backend?sort=bad_column')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $olderPos = array_search($older->id, $ids, true);
        $newerPos = array_search($newer->id, $ids, true);

        $this->assertNotFalse($olderPos);
        $this->assertNotFalse($newerPos);
        $this->assertLessThan($newerPos, $olderPos);
    }

    /** 会員一覧は emailVerifiedAt で並び替える */
    public function test_customers_index_sorts_by_email_verified_at(): void
    {
        $older = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => now()->subDay(),
        ]);
        $newer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => now(),
        ]);

        $response = $this->getJson('/api/admin/users/customers?sort=emailVerifiedAt&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $olderPos = array_search($older->id, $ids, true);
        $newerPos = array_search($newer->id, $ids, true);

        $this->assertNotFalse($olderPos);
        $this->assertNotFalse($newerPos);
        $this->assertLessThan($newerPos, $olderPos);
    }

    /** 会員一覧は ID で新しい順／古い順に並び替える */
    public function test_customers_index_sorts_by_id(): void
    {
        $older = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $newer = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $newestIds = collect(
            $this->getJson('/api/admin/users/customers?sort=id&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $oldestIds = collect(
            $this->getJson('/api/admin/users/customers?sort=id&dir=asc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $newestIds);
        $this->assertSame([$older->id, $newer->id], $oldestIds);
    }

    /** 会員一覧は snake の sort を既定順へ落とす */
    public function test_customers_index_ignores_snake_sort(): void
    {
        $older = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'created_at' => now()->subDay(),
            'email_verified_at' => now(),
        ]);
        $newer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'created_at' => now(),
            'email_verified_at' => now()->subDay(),
        ]);

        $response = $this->getJson('/api/admin/users/customers?sort=email_verified_at&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$older->id, $newer->id], $ids);
    }

    /** backend / customers で perPage を独立に指定できる */
    public function test_segment_indexes_accept_independent_per_page(): void
    {
        config(['shocotte.admin_list_per_page.allowed' => [2, 3, 10, 20],
            'shocotte.admin_list_per_page.default' => 20,
        ]);

        User::factory()->count(3)->editor()->create();
        User::factory()->count(5)->create(['role' => RoleSlug::Customer->value]);

        $backend = $this->getJson('/api/admin/users/backend?perPage=2')->assertOk();
        $customers = $this->getJson('/api/admin/users/customers?perPage=3')->assertOk();

        $this->assertCount(2, $backend->json('data'));
        $this->assertSame(2, $backend->json('perPage'));
        $this->assertCount(3, $customers->json('data'));
        $this->assertSame(3, $customers->json('perPage'));
    }
}
