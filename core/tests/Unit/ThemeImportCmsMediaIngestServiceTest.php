<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportCmsMediaIngestService;
use App\Models\Media;
use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * テーマ取込 media の CMS Media 化
 */
final class ThemeImportCmsMediaIngestServiceTest extends TestCase
{
    use RefreshDatabase;

    /** 新規ファイルを Media に取り込む */
    #[Test]
    public function test_ingests_new_media_file(): void
    {
        Storage::fake('public');
        $actor = User::factory()->create();
        $dir = sys_get_temp_dir().'/shocotte-cms-media-ingest-'.uniqid('', true);
        mkdir($dir.'/media', 0777, true);
        $source = $dir.'/media/hero.png';
        file_put_contents($source, base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        ));

        $urls = app(ThemeImportCmsMediaIngestService::class)->ingestFromInputDir(
            $dir,
            ['media/hero.png'],
            $actor->id,
        );

        $this->assertArrayHasKey('media/hero.png', $urls);
        $this->assertMatchesRegularExpression('#^/storage/media/.+#', $urls['media/hero.png']);
        $this->assertDatabaseHas('media', ['original_name' => 'hero.png']);

        LocalDirectory::removeRecursively($dir);
    }

    /** 同名は上書き（行を増やさない） */
    #[Test]
    public function test_overwrites_same_original_name(): void
    {
        Storage::fake('public');
        $actor = User::factory()->create();
        $existing = Media::factory()->create([
            'original_name' => 'hero.png',
            'path' => 'media/existing-hero.png',
            'content_hash' => str_repeat('a', 64),
        ]);
        Storage::disk('public')->put('media/existing-hero.png', 'old');

        $dir = sys_get_temp_dir().'/shocotte-cms-media-ingest-'.uniqid('', true);
        mkdir($dir.'/media', 0777, true);
        $source = $dir.'/media/hero.png';
        file_put_contents($source, 'new-bytes');

        app(ThemeImportCmsMediaIngestService::class)->ingestFromInputDir(
            $dir,
            ['media/hero.png'],
            $actor->id,
        );

        $this->assertSame(1, Media::query()->where('original_name', 'hero.png')->count());
        $fresh = Media::query()->findOrFail($existing->id);
        $this->assertSame('media/existing-hero.png', $fresh->path);
        $this->assertSame('new-bytes', Storage::disk('public')->get('media/existing-hero.png'));

        LocalDirectory::removeRecursively($dir);
    }
}
