<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\ActivityLog;
use App\Models\Article;
use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;
use Tests\TestCase;
use ZipArchive;

/**
 * サイト初期化 API の DB リセット（migrate:fresh）— 他テストと DB 状態を分離
 */
#[RunTestsInSeparateProcesses]
final class SiteInitializeResetTest extends TestCase
{
    use RefreshDatabase;

    /** API 内の migrate:fresh と衝突しないようトランザクションで包まない */
    protected array $connectionsToTransact = [];

    private string $tempWebPath = '';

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

        // 開発の web/src/themes を消さないよう、初期化のテーマ掃除は一時ツリーに向ける
        $this->tempWebPath = sys_get_temp_dir().'/shocotte-site-init-reset-'.uniqid('', true);
        $themesDir = $this->tempWebPath.'/src/themes';
        mkdir($themesDir.'/default', 0777, true);
        mkdir($themesDir.'/journal', 0777, true);
        mkdir($themesDir.'/_shared', 0777, true);
        mkdir($themesDir.'/kb041-reset-extra', 0777, true);
        file_put_contents($themesDir.'/default/keep.txt', 'default');
        file_put_contents($themesDir.'/kb041-reset-extra/gone.txt', 'extra');
        $publicExtra = $this->tempWebPath.'/public/themes/kb041-reset-extra';
        mkdir($publicExtra, 0777, true);
        file_put_contents($publicExtra.'/asset.txt', 'asset');
        config(['shocotte.theme.web_path' => $this->tempWebPath,
            'shocotte.theme.import_registry_command' => 'true',
        ]);
    }

    /** {@inheritDoc} */
    protected function tearDown(): void
    {
        if ($this->tempWebPath !== '' && is_dir($this->tempWebPath)) {
            LocalDirectory::removeRecursively($this->tempWebPath);
        }

        parent::tearDown();
    }

    /** 初期化後はデモが入り、旧会員・操作履歴は消え、追加テーマは消え、init admin でログインできる */
    public function test_initialize_resets_database_and_seeds_demo(): void
    {
        $devMedia = base_path('storage/app/public/media');
        $testMedia = Storage::disk('public')->path('media');
        $this->assertNotSame(
            realpath($devMedia) ?: $devMedia,
            realpath($testMedia) ?: $testMedia,
            'サイト初期化が開発 media volume を消してはいけない',
        );

        $oldCustomer = User::factory()->create([
            'email' => 'old-customer@example.com',
            'role' => RoleSlug::Customer->value,
            'password' => Hash::make('secret123'),
        ]);
        ActivityLog::factory()->create([
            'user_id' => $oldCustomer->id,
            'action' => 'test.keep.me.not',
        ]);
        Article::factory()->create(['slug' => 'should-be-wiped', 'title' => '旧記事']);

        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/admin/settings/initialize', [
            'confirm' => true,
            'backup' => true,
        ])->assertOk();

        $response->assertJsonPath('ok', true);
        $this->assertNotNull($response->json('backup.filename'));
        $backupPath = (string) $response->json('backup.absolutePath');
        $this->assertFileExists($backupPath);

        $zip = new ZipArchive;
        $this->assertTrue($zip->open($backupPath, ZipArchive::RDONLY));
        $sqlName = pathinfo(basename($backupPath), PATHINFO_FILENAME).'.sql';
        $sql = $zip->getFromName($sqlName);
        $this->assertIsString($sql);
        $this->assertStringContainsString('CREATE TABLE', $sql);
        $this->assertStringContainsString('INSERT INTO "users"', $sql);
        $this->assertStringContainsString('old-customer@example.com', $sql);
        $this->assertStringContainsString('should-be-wiped', $sql);
        $this->assertNotFalse($zip->locateName('themes/src/kb041-reset-extra/gone.txt'));
        $this->assertNotFalse($zip->locateName('themes/public/kb041-reset-extra/asset.txt'));
        $zip->close();

        $this->assertDirectoryDoesNotExist($this->tempWebPath.'/src/themes/kb041-reset-extra');
        $this->assertDirectoryDoesNotExist($this->tempWebPath.'/public/themes/kb041-reset-extra');
        $this->assertDirectoryExists($this->tempWebPath.'/src/themes/default');
        $this->assertDirectoryExists($this->tempWebPath.'/src/themes/journal');
        $this->assertDirectoryExists($this->tempWebPath.'/src/themes/_shared');
        $this->assertFileExists($this->tempWebPath.'/src/themes/default/keep.txt');

        $adminEmail = (string) config('shocotte.init_admin.email');
        $this->assertDatabaseHas('users', [
            'email' => $adminEmail,
            'role' => RoleSlug::Admin->value,
        ]);
        $this->assertDatabaseMissing('users', ['email' => 'old-customer@example.com']);
        $this->assertDatabaseMissing('activity_logs', ['action' => 'test.keep.me.not']);
        $this->assertDatabaseMissing('articles', ['slug' => 'should-be-wiped']);
        $this->assertDatabaseHas('articles', ['slug' => 'hello-shocotte']);
        $this->assertDatabaseHas('pages', ['slug' => 'about']);
        $this->assertDatabaseHas('pages', [
            'slug' => 'articles',
            'page_type' => 'articles',
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $adminEmail,
            'password' => (string) config('shocotte.init_admin.password'),
        ])->assertOk();

        Sanctum::actingAs(User::query()->where('email', $adminEmail)->firstOrFail());
        $filename = (string) $response->json('backup.filename');
        $this->get('/api/admin/settings/initialize/backups/'.$filename)
            ->assertOk()
            ->assertHeader('content-type', 'application/zip');

        $this->getJson('/api/admin/settings/initialize/backups')
            ->assertOk()
            ->assertJsonFragment(['filename' => $filename]);
    }
}
