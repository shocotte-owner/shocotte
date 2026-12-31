<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Media\Actions\DeleteMediaAction;
use App\Domain\Media\Actions\StoreMediaAction;
use App\Domain\Media\Dto\StoreMediaInput;
use App\Domain\Media\Exceptions\MediaOverwriteTargetInvalid;
use App\Domain\Media\Services\MediaDuplicateCheckService;
use App\Domain\Media\Services\MediaReadService;
use App\Domain\Media\Services\MediaStorageService;
use App\Domain\Media\Services\MediaWriteService;
use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Throwable;

/** メディア Domain Service / Action */
class MediaStorageServiceTest extends TestCase
{
    use RefreshDatabase;

    private MediaStorageService $storage;

    private StoreMediaAction $store;

    private DeleteMediaAction $delete;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->storage = new MediaStorageService;
        $this->store = new StoreMediaAction(
            $this->storage,
            new MediaWriteService,
            new MediaReadService,
            new ActivityLogWriteService,
            new MediaDuplicateCheckService,
        );
        $this->delete = new DeleteMediaAction(
            new MediaWriteService,
            new ActivityLogWriteService,
        );
    }

    /** UploadedFile なしで localPath から public disk に保存できる */
    public function test_store_from_local_path_without_uploaded_file(): void
    {
        $temp = tempnam(sys_get_temp_dir(), 'media');
        $this->assertNotFalse($temp);
        file_put_contents($temp, 'fake-image-bytes');

        try {
            $path = $this->storage->storeFromLocalPath($temp);

            $this->assertStringStartsWith('media/', $path);
            Storage::disk('public')->assertExists($path);
        } finally {
            @unlink($temp);
        }
    }

    /**
     * アップロードはストレージ保存と DB メタを記録する
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_store_uploads_file_and_records_metadata(): void
    {
        $user = User::factory()->create();
        $file = UploadedFile::fake()->create('photo.jpg', 100, 'image/jpeg');
        $localPath = $file->getRealPath();
        $this->assertNotFalse($localPath);

        $media = $this->store->execute(new StoreMediaInput(
            localPath: $localPath,
            originalName: 'photo.jpg',
            mimeType: 'image/jpeg',
            size: 100 * 1024,
            actorId: $user->id,
        ));

        $this->assertDatabaseHas('media', [
            'id' => $media->id,
            'disk' => 'public',
            'uploaded_by' => $user->id,
            'original_name' => 'photo.jpg',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $user->id,
            'action' => 'media.created',
            'subject_id' => $media->id,
        ]);
        Storage::disk('public')->assertExists($media->path);
    }

    /**
     * 削除で DB レコードが消え、実ファイルは残る
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_delete_removes_media_record_but_keeps_file(): void
    {
        $actor = User::factory()->create();
        $media = Media::factory()->create(['path' => 'media/kept-file.jpg']);
        Storage::disk('public')->put($media->path, 'keep-me');

        $this->delete->execute($media, $actor->id);

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'media.deleted',
            'subject_id' => $media->id,
        ]);
        Storage::disk('public')->assertExists('media/kept-file.jpg');
    }

    /** computeContentHash は SHA-256 を返す */
    public function test_compute_content_hash(): void
    {
        $temp = tempnam(sys_get_temp_dir(), 'hash');
        $this->assertNotFalse($temp);
        file_put_contents($temp, 'hash-target');

        try {
            $this->assertSame(
                hash('sha256', 'hash-target'),
                $this->storage->computeContentHash($temp),
            );
        } finally {
            @unlink($temp);
        }
    }

    /** overwrite で overwriteMediaId が無いと Domain 例外になる */
    public function test_overwrite_without_media_id_throws_domain_exception(): void
    {
        $user = User::factory()->create();
        $file = UploadedFile::fake()->create('photo.jpg', 10, 'image/jpeg');
        $localPath = $file->getRealPath();
        $this->assertNotFalse($localPath);

        $this->expectException(MediaOverwriteTargetInvalid::class);
        $this->expectExceptionMessage('overwriteMediaId is required for overwrite.');

        $this->store->execute(new StoreMediaInput(
            localPath: $localPath,
            originalName: 'photo.jpg',
            mimeType: 'image/jpeg',
            size: 10 * 1024,
            actorId: $user->id,
            duplicateAction: 'overwrite',
            overwriteMediaId: null,
        ));
    }

    /** overwrite で存在しない ID は Domain 例外になる */
    public function test_overwrite_with_missing_media_id_throws_domain_exception(): void
    {
        $user = User::factory()->create();
        $file = UploadedFile::fake()->create('photo.jpg', 10, 'image/jpeg');
        $localPath = $file->getRealPath();
        $this->assertNotFalse($localPath);

        $this->expectException(MediaOverwriteTargetInvalid::class);
        $this->expectExceptionMessage('Overwrite target media was not found.');

        $this->store->execute(new StoreMediaInput(
            localPath: $localPath,
            originalName: 'photo.jpg',
            mimeType: 'image/jpeg',
            size: 10 * 1024,
            actorId: $user->id,
            duplicateAction: 'overwrite',
            overwriteMediaId: 999_999,
        ));
    }

    /** replaceAtPath は既存 path の内容を置き換える */
    public function test_replace_at_path_overwrites_file(): void
    {
        $path = 'media/replace-me.jpg';
        Storage::disk('public')->put($path, 'before');

        $temp = tempnam(sys_get_temp_dir(), 'replace');
        $this->assertNotFalse($temp);
        file_put_contents($temp, 'after');

        try {
            $this->storage->replaceAtPath($path, $temp);
            $this->assertSame('after', Storage::disk('public')->get($path));
        } finally {
            @unlink($temp);
        }
    }
}
