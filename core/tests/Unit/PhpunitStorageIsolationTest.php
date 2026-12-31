<?php

declare(strict_types=1);

namespace Tests\Unit;

use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * PHPUnit が開発 Docker の media volume を消さないこと
 */
final class PhpunitStorageIsolationTest extends TestCase
{
    /** storage_path は開発 storage と同じであってはならない */
    public function test_phpunit_storage_path_is_not_development_storage(): void
    {
        $used = realpath(storage_path()) ?: storage_path();
        $dev = realpath(base_path('storage')) ?: base_path('storage');

        $this->assertNotSame($dev, $used);
        $this->assertStringContainsString('phpunit-app', storage_path());
    }

    /** 公開ディスクの media/ は compose の media-data volume ではない */
    public function test_public_disk_media_is_not_the_dev_volume(): void
    {
        $devMedia = base_path('storage/app/public/media');
        $testMedia = Storage::disk('public')->path('media');

        $this->assertNotSame(
            realpath($devMedia) ?: $devMedia,
            realpath($testMedia) ?: $testMedia,
        );
    }
}
