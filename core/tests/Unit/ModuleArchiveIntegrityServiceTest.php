<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Services\ModuleArchiveConstraints;
use App\Domain\Module\Services\ModuleArchiveIntegrityService;
use App\Domain\Module\Services\ModuleSignature;
use JsonException;
use RuntimeException;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;
use ZipArchive;

/** モジュール zip のサイズとパス */
final class ModuleArchiveIntegrityServiceTest extends TestCase
{
    /** 同梱テストと fixture も署名済みファイル一覧で検証する */
    public function test_bundled_tests_are_verified_and_tampering_is_rejected(): void
    {
        foreach (['change', 'missing', 'extra'] as $mutation) {
            $zipPath = ModuleZipFactory::withTests(ModuleZipFactory::minimalZip('test-bundle'), 'test-bundle');
            try {
                app(ModuleArchiveIntegrityService::class)->assertAcceptable($zipPath, 'file');
                $zip = new ZipArchive;
                $zip->open($zipPath);
                match ($mutation) {
                    'change' => $zip->addFromString('TestBundle/Tests/Unit/BundledUnitTest.php', '<?php throw new Exception;'),
                    'missing' => $zip->deleteName('TestBundle/Tests/Feature/BundledFeatureTest.php'),
                    'extra' => $zip->addFromString('TestBundle/Tests/Fixtures/unlisted.json', '{}'),
                };
                $zip->close();
                $this->assertRejected($zipPath, __('admin.ui.modules.errors.archiveRejected'), 'Modified tests were accepted.');
            } finally {
                unlink($zipPath);
            }
        }
    }

    /**
     * 展開比が異常な zip は拒否する
     */
    public function test_rejects_highly_compressible_archive(): void
    {
        $zipPath = $this->zipWithEntries([
            'payload.txt' => str_repeat('0', ModuleArchiveConstraints::COMPRESSION_RATIO_FLOOR_BYTES),
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.archiveRejected'),
                'Highly compressible archive was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * エントリ数が上限を超える zip は拒否する
     */
    public function test_rejects_archive_with_too_many_entries(): void
    {
        $entries = [];
        for ($index = 0; $index <= ModuleArchiveConstraints::MAX_ENTRIES; $index++) {
            $entries['f'.$index.'.txt'] = 'a';
        }

        $zipPath = $this->zipWithEntries($entries);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.archiveRejected'),
                'Archive with too many entries was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 親ディレクトリへ出るパスは拒否する
     */
    public function test_rejects_parent_directory_entry(): void
    {
        $zipPath = $this->zipWithEntries([
            '../evil.txt' => 'x',
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.unsafeArchivePaths'),
                'Parent directory entry was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 別の鍵で署名した zip は拒否する
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_rejects_signature_from_another_key(): void
    {
        $zipPath = ModuleZipFactory::minimalZip('foreign-mod');
        $zip = new ZipArchive;
        if ($zip->open($zipPath) !== true) {
            throw new RuntimeException('Unable to open zip.');
        }

        $manifest = $zip->getFromName('module.json');
        if (! is_string($manifest) || $manifest === '') {
            throw new RuntimeException('module.json is missing.');
        }

        $keypair = sodium_crypto_sign_keypair();
        $signature = sodium_crypto_sign_detached($manifest, sodium_crypto_sign_secretkey($keypair));
        $zip->deleteName('signature.sig');
        $zip->addFromString('signature.sig', base64_encode($signature));
        $zip->close();

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.archiveRejected'),
                'Signature from another key was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * エントリ数が上限ちょうどならサイズでは拒否しない
     */
    public function test_accepts_entry_count_at_the_limit_until_manifest_is_missing(): void
    {
        $entries = [];
        for ($index = 0; $index < ModuleArchiveConstraints::MAX_ENTRIES; $index++) {
            $entries['f'.$index.'.txt'] = 'a';
        }

        $zipPath = $this->zipWithEntries($entries);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.manifestMissing'),
                'Entry count at the limit was rejected as too large.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 圧縮比の判定対象より 1 バイト小さい展開はサイズでは拒否しない
     */
    public function test_accepts_compression_sample_below_the_floor(): void
    {
        $zipPath = $this->zipWithEntries([
            'payload.txt' => str_repeat('0', ModuleArchiveConstraints::COMPRESSION_RATIO_FLOOR_BYTES - 1),
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.manifestMissing'),
                'Payload below the compression floor was rejected as too large.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * パス要素が . のエントリは拒否する
     */
    public function test_rejects_dot_segment(): void
    {
        $zipPath = $this->zipWithEntries([
            'foo/./bar.txt' => 'x',
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.unsafeArchivePaths'),
                'Dot segment was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * シンボリックリンクは拒否する
     */
    public function test_rejects_symlink_entry(): void
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-link-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);
        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create zip.');
        }

        $zip->addFromString('link.txt', 'target');
        $zip->setExternalAttributesName('link.txt', ZipArchive::OPSYS_UNIX, 0120000 << 16);
        $zip->close();

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.unsafeArchivePaths'),
                'Symlink entry was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 空ディレクトリのエントリは拒否する
     */
    public function test_rejects_empty_directory_entry(): void
    {
        $zipPath = ModuleZipFactory::minimalZip('dir-mod');
        $zip = new ZipArchive;
        if ($zip->open($zipPath) !== true) {
            throw new RuntimeException('Unable to open module zip.');
        }

        $zip->addEmptyDir('Extra/');
        $zip->close();

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.archiveRejected'),
                'Empty directory entry was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 同じパスのエントリが 2 つある zip は拒否する
     */
    public function test_rejects_duplicate_path(): void
    {
        $zipPath = $this->zipWithDuplicateName('dup.txt', 'a');

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.unsafeArchivePaths'),
                'Duplicate path was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * ディレクトリ名の大文字小文字だけが異なるパスは拒否する
     */
    public function test_rejects_case_insensitive_directory_collision(): void
    {
        $zipPath = $this->zipWithEntries([
            'Ec/Database/Seeders/Defaults.php' => '<?php',
            'Ec/database/migrations/2026_01_01_000000_create.php' => '<?php',
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.caseInsensitivePathConflict'),
                'Case-insensitive directory collision was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * ファイル名の大文字小文字だけが異なるパスは拒否する
     */
    public function test_rejects_case_insensitive_file_collision(): void
    {
        $zipPath = $this->zipWithEntries([
            'Ec/Database/Seeders/Defaults.php' => '<?php',
            'Ec/Database/Seeders/defaults.php' => '<?php',
        ]);

        try {
            $this->assertRejected(
                $zipPath,
                __('admin.ui.modules.errors.caseInsensitivePathConflict'),
                'Case-insensitive file collision was accepted.',
            );
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 壊れた公開鍵は利用者向けの拒否と区別する
     */
    public function test_invalid_public_key_is_a_runtime_failure(): void
    {
        $this->expectException(RuntimeException::class);
        ModuleSignature::decoded('abc');
    }

    /**
     * @param string $zipPath  Zip 絶対パス
     * @param string $message  期待する errors.file
     * @param string $accepted 通ってしまったときの説明
     */
    private function assertRejected(string $zipPath, string $message, string $accepted): void
    {
        try {
            $this->app->make(ModuleArchiveIntegrityService::class)->assertAcceptable($zipPath);
            $this->fail($accepted);
        } catch (InvalidModuleArchive $exception) {
            $this->assertSame($message, $exception->errors['file'][0] ?? null);
        }
    }

    /**
     * @param string $name     重複させるエントリ名
     * @param string $contents 本文
     */
    private function zipWithDuplicateName(string $name, string $contents): string
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-dup-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);
        $crc = crc32($contents);
        $size = strlen($contents);
        $nameLength = strlen($name);
        $local = pack(
            'VvvvvvVVVvv',
            0x04034B50,
            20,
            0,
            0,
            0,
            0,
            $crc,
            $size,
            $size,
            $nameLength,
            0,
        ).$name.$contents;
        $secondOffset = strlen($local);
        $body = $local.$local;
        $centralEntry = pack(
            'VvvvvvvVVVvvvvvVV',
            0x02014B50,
            20,
            20,
            0,
            0,
            0,
            0,
            $crc,
            $size,
            $size,
            $nameLength,
            0,
            0,
            0,
            0,
            0,
            0,
        ).$name;
        $central = $centralEntry.pack(
            'VvvvvvvVVVvvvvvVV',
            0x02014B50,
            20,
            20,
            0,
            0,
            0,
            0,
            $crc,
            $size,
            $size,
            $nameLength,
            0,
            0,
            0,
            0,
            0,
            $secondOffset,
        ).$name;
        $end = pack('VvvvvVVv', 0x06054B50, 0, 0, 2, 2, strlen($central), strlen($body), 0);
        file_put_contents($zipPath, $body.$central.$end);

        return $zipPath;
    }

    /**
     * @param array<string, string> $entries エントリ名と本文
     */
    private function zipWithEntries(array $entries): string
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-integrity-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);
        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create zip.');
        }

        foreach ($entries as $name => $contents) {
            $zip->addFromString($name, $contents);
        }

        $zip->close();

        return $zipPath;
    }
}
