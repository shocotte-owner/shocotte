<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Module;
use App\Models\User;
use App\Support\ModuleKey;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** モジュール zip の署名とファイルハッシュ */
final class ModuleArchiveIntegrityApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * テストで置いた zip と展開先を片付ける
     */
    protected function tearDown(): void
    {
        foreach (['unsigned-mod', 'rewrite-mod', 'retarget-mod', 'extra-mod', 'tamper-mod', 'keep-mod', 'rename-mod'] as $key) {
            ModuleZipFactory::removeInstalledDirectory($key);
            $stored = storage_path('app/modules/'.$key.'.zip');
            if (is_file($stored)) {
                unlink($stored);
            }
        }

        parent::tearDown();
    }

    /**
     * 署名が無い zip は保管しない
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_upload_rejects_zip_without_signature_and_does_not_store_it(): void
    {
        $this->assertUploadRejected(
            'unsigned-mod',
            ModuleZipFactory::minimalZipWithoutSignature('unsigned-mod'),
        );
    }

    /**
     * files を書き換えて署名を更新しない zip は拒否する
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_upload_rejects_rewritten_files_without_a_new_signature(): void
    {
        $this->assertUploadRejected(
            'rewrite-mod',
            ModuleZipFactory::minimalZipWithRewrittenFiles('rewrite-mod'),
        );
    }

    /**
     * 中身と files を合わせて更新しても、署名が古ければ拒否する
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_upload_rejects_payload_change_when_signature_is_stale(): void
    {
        $this->assertUploadRejected(
            'retarget-mod',
            ModuleZipFactory::minimalZipWithRetargetedPayload('retarget-mod'),
        );
    }

    /**
     * files に無いファイルが入っている zip は拒否する
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_upload_rejects_unlisted_file(): void
    {
        $this->assertUploadRejected(
            'extra-mod',
            ModuleZipFactory::minimalZipWithUnlistedFile('extra-mod'),
        );
    }

    /**
     * 保管 zip を改変した install は app/Modules へ展開しない
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_install_does_not_extract_when_stored_zip_fails_integrity(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $key = 'tamper-mod';
        $this->upload($key, ModuleZipFactory::minimalZip($key));

        $stored = storage_path('app/modules/'.$key.'.zip');
        $tampered = ModuleZipFactory::minimalZipWithoutSignature($key);
        File::copy($tampered, $stored);
        @unlink($tampered);

        $directory = app_path('Modules/'.ModuleKey::directoryName($key));
        $this->assertFileDoesNotExist($directory);

        $this->postJson('/api/admin/modules/'.$key.'/install')
            ->assertStatus(422)
            ->assertJsonPath('errors.archivePath.0', __('admin.ui.modules.errors.archiveRejected'));

        $this->assertFileDoesNotExist($directory);
    }

    /**
     * 不正な upload は既存の保管 zip と登録行を残す
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_rejected_upload_keeps_the_existing_archive(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $key = 'keep-mod';
        $this->upload($key, ModuleZipFactory::minimalZip($key))->assertCreated();
        $stored = storage_path('app/modules/'.$key.'.zip');
        $before = hash_file('sha256', $stored);
        $version = Module::query()->find($key)?->version;

        $this->upload($key, ModuleZipFactory::minimalZipWithoutSignature($key))
            ->assertStatus(422)
            ->assertJsonPath('errors.file.0', __('admin.ui.modules.errors.archiveRejected'));

        $this->assertSame($before, hash_file('sha256', $stored));
        $this->assertSame($version, Module::query()->find($key)?->version);
    }

    /**
     * ファイル名を変えても module.json の key を使う
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_upload_reads_the_key_from_the_signed_manifest(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $zipPath = ModuleZipFactory::minimalZip('rename-mod');
        $upload = UploadedFile::fake()->createWithContent(
            'other-name.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])
            ->assertCreated()
            ->assertJsonPath('module.key', 'rename-mod');
    }

    /**
     * @param string $key     モジュールキー
     * @param string $zipPath Zip 絶対パス
     */
    private function assertUploadRejected(string $key, string $zipPath): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->upload($key, $zipPath)->assertStatus(422)
            ->assertJsonPath('errors.file.0', __('admin.ui.modules.errors.archiveRejected'));

        $this->assertNull(Module::query()->find($key));
        $this->assertFileDoesNotExist(storage_path('app/modules/'.$key.'.zip'));
    }

    /**
     * @param string $key     モジュールキー
     * @param string $zipPath Zip 絶対パス
     */
    private function upload(string $key, string $zipPath): TestResponse
    {
        $upload = UploadedFile::fake()->createWithContent(
            $key.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        return $this->postJson('/api/admin/modules/upload', ['file' => $upload]);
    }
}
