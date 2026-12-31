<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Services\ModuleOwnedPermissionPurgeService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** モジュール所有権限の purge */
final class ModuleOwnedPermissionPurgeServiceTest extends TestCase
{
    use RefreshDatabase;

    /** `{key}.*` だけ消し、他 slug と pivot を残さない */
    public function test_purge_removes_prefixed_permissions_and_pivots_only(): void
    {
        Schema::create('permissions', function (Blueprint $table): void {
            $table->id();
            $table->string('slug');
            $table->string('name');
            $table->timestamps();
        });
        Schema::create('permission_role', function (Blueprint $table): void {
            $table->unsignedBigInteger('permission_id');
            $table->unsignedBigInteger('role_id');
        });

        $ecId = DB::table('permissions')->insertGetId([
            'slug' => 'ec.orders.manage',
            'name' => 'EC Orders',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $coreId = DB::table('permissions')->insertGetId([
            'slug' => 'articles.manage',
            'name' => 'Articles',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $roleId = DB::table('roles')->insertGetId([
            'slug' => 'purge-fixture-role',
            'name' => 'Purge Fixture',
            'can_access_backend' => true,
            'is_builtin' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('permission_role')->insert([
            ['permission_id' => $ecId, 'role_id' => $roleId],
            ['permission_id' => $coreId, 'role_id' => $roleId],
        ]);

        $this->app->make(ModuleOwnedPermissionPurgeService::class)->purgeForModule('ec');

        $this->assertDatabaseMissing('permissions', ['slug' => 'ec.orders.manage']);
        $this->assertDatabaseHas('permissions', ['slug' => 'articles.manage']);
        $this->assertDatabaseMissing('permission_role', ['permission_id' => $ecId]);
        $this->assertDatabaseHas('permission_role', ['permission_id' => $coreId]);
    }
}
