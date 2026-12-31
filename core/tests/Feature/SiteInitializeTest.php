<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\SiteInitialize\Exceptions\SiteInitializeNotAllowed;
use App\Domain\SiteInitialize\Services\SiteInitializeService;
use App\Models\User;
use Illuminate\Database\MariaDbConnection;
use Illuminate\Database\MySqlConnection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * サイト初期化 API（migrate:fresh --seed 相当）
 */
final class SiteInitializeTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();

        $dir = storage_path('app/site-initialize-backups');
        File::ensureDirectoryExists($dir);
        foreach (File::files($dir) as $file) {
            if (str_ends_with($file->getFilename(), '.zip')) {
                File::delete($file->getPathname());
            }
        }
    }

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    /** MySQL と MariaDB の接続を外部 DB への接続なしで選択できる */
    public function test_mysql_and_mariadb_connections_remain_available(): void
    {
        $mysql = DB::connection('mysql');
        $mariadb = DB::connection('mariadb');

        $this->assertInstanceOf(MySqlConnection::class, $mysql);
        $this->assertInstanceOf(MariaDbConnection::class, $mariadb);
        $this->assertSame('mysql', $mysql->getDriverName());
        $this->assertSame('mariadb', $mariadb->getDriverName());
        $this->assertSame($mysql->getConfig('host'), $mariadb->getConfig('host'));
        $this->assertSame($mysql->getConfig('database'), $mariadb->getConfig('database'));
        $this->assertSame('sqlite', DB::getDefaultConnection());
    }

    /** confirm なしは 422 */
    public function test_initialize_requires_confirm(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/initialize', [
            'backup' => false,
        ])->assertStatus(422)->assertJsonValidationErrors(['confirm']);
    }

    /** editor は 403 */
    public function test_initialize_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/settings/initialize', [
            'confirm' => true,
            'backup' => false,
        ])->assertForbidden();
    }

    /** 本番は既定で拒否（HTTP ではなくサービス契約） */
    public function test_initialize_forbidden_in_production_by_default(): void
    {
        config(['shocotte.site_initialize.allow_in_production' => false]);
        $this->app->detectEnvironment(static fn (): string => 'production');

        $this->expectException(SiteInitializeNotAllowed::class);
        app(SiteInitializeService::class)->assertAllowed();
    }

    /** 不正なバックアップファイル名は 404 */
    public function test_download_rejects_invalid_filename(): void
    {
        Sanctum::actingAs($this->admin());

        $this->get('/api/admin/settings/initialize/backups/../etc/passwd')
            ->assertNotFound();
    }
}
