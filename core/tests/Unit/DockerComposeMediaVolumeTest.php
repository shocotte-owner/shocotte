<?php

declare(strict_types=1);

namespace Tests\Unit;

use Tests\TestCase;

/**
 * 開発 Docker のメディア永続化（compose 契約）
 *
 * docker-compose.dev.yml は core コンテナへ bind されている
 */
final class DockerComposeMediaVolumeTest extends TestCase
{
    /** bind mount だけだと Docker 再起動でアップロード実体が落ち、DB 行だけ残る */
    public function test_dev_compose_persists_media_in_named_volume(): void
    {
        $path = base_path('docker-compose.dev.yml');
        $this->assertFileExists($path);

        $yml = (string) file_get_contents($path);

        $this->assertMatchesRegularExpression(
            '#media-data:/var/www/html/storage/app/public/media#',
            $yml,
        );
        $this->assertMatchesRegularExpression(
            '/^ {2}media-data:\s*$/m',
            $yml,
        );
    }
}
