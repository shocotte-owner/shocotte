<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\ModuleManifest;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use RuntimeException;
use ZipArchive;

/**
 * モジュール zip の署名とファイルハッシュを確かめる
 */
final readonly class ModuleArchiveIntegrityService
{
    /**
     * @param ModuleManifestValidator  $manifests   Manifest 検証
     * @param ModuleArchiveConstraints $constraints パスと展開サイズ
     */
    public function __construct(
        private ModuleManifestValidator $manifests,
        private ModuleArchiveConstraints $constraints,
    ) {}

    /**
     * パス、サイズ、署名、対応バージョン、ファイルハッシュを確かめる
     *
     * @param string $zipAbsolutePath Zip 絶対パス
     * @param string $errorKey        エラーキー
     *
     * @throws InvalidModuleArchive 検証失敗時
     * @throws RuntimeException    検証鍵または sodium が使えないとき
     */
    public function assertAcceptable(string $zipAbsolutePath, string $errorKey = 'file'): ModuleManifest
    {
        $zip = $this->open($zipAbsolutePath, $errorKey);

        try {
            $this->constraints->assertSafe($zip, $errorKey);
            $this->assertNoDirectoryEntries($zip, $errorKey);
            $manifestBytes = $this->manifestBytes($zip, $errorKey);
            $this->assertSignature($zip, $manifestBytes, $errorKey);
            $manifest = $this->manifests->parseJson($manifestBytes);
            $this->assertFileHashes($zip, $manifestBytes, $errorKey);

            return $manifest;
        } finally {
            $zip->close();
        }
    }

    /**
     * @param string $zipAbsolutePath Zip 絶対パス
     * @param string $errorKey        エラーキー
     *
     * @throws InvalidModuleArchive Zip を開けないとき
     */
    private function open(string $zipAbsolutePath, string $errorKey): ZipArchive
    {
        $zip = new ZipArchive;
        if ($zip->open($zipAbsolutePath) !== true) {
            throw new InvalidModuleArchive([
                $errorKey => [__('admin.ui.modules.errors.unableToOpenArchive')],
            ]);
        }

        return $zip;
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     *
     * @throws InvalidModuleArchive Module.json が無いとき
     */
    private function manifestBytes(ZipArchive $zip, string $errorKey): string
    {
        $raw = $zip->getFromName('module.json');
        if (! is_string($raw) || $raw === '') {
            throw new InvalidModuleArchive([
                $errorKey => [__('admin.ui.modules.errors.manifestMissing')],
            ]);
        }

        return $raw;
    }

    /**
     * @param ZipArchive $zip           開いたアーカイブ
     * @param string     $manifestBytes Module.json のバイト列
     * @param string     $errorKey      エラーキー
     *
     * @throws InvalidModuleArchive 署名が無い、または一致しないとき
     * @throws RuntimeException    Sodium が使えないとき
     */
    private function assertSignature(ZipArchive $zip, string $manifestBytes, string $errorKey): void
    {
        if (! function_exists('sodium_crypto_sign_verify_detached')) {
            throw new RuntimeException('sodium is required to verify module archives.');
        }

        $signature = $this->signatureBytes($zip, $errorKey);
        $publicKey = $this->publicKeyBytes();
        if (! sodium_crypto_sign_verify_detached($signature, $manifestBytes, $publicKey)) {
            throw $this->rejected($errorKey);
        }
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     * @return non-empty-string
     *
     * @throws InvalidModuleArchive 署名が読めないとき
     */
    private function signatureBytes(ZipArchive $zip, string $errorKey): string
    {
        $raw = $zip->getFromName('signature.sig');
        if (! is_string($raw)) {
            throw $this->rejected($errorKey);
        }

        $line = trim($raw);
        if ($line === '' || str_contains($line, "\n")) {
            throw $this->rejected($errorKey);
        }

        $signature = base64_decode($line, true);
        if (! is_string($signature) || strlen($signature) !== SODIUM_CRYPTO_SIGN_BYTES) {
            throw $this->rejected($errorKey);
        }

        return $signature;
    }

    /**
     * @return non-empty-string
     *
     * @throws RuntimeException 公開鍵が読めないとき
     */
    private function publicKeyBytes(): string
    {
        $decoded = ModuleSignature::decoded(ModuleSignature::publicKey());

        return $decoded;
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     *
     * @throws InvalidModuleArchive ディレクトリエントリがあるとき
     */
    private function assertNoDirectoryEntries(ZipArchive $zip, string $errorKey): void
    {
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);
            if (is_string($name) && str_ends_with($name, '/')) {
                throw $this->rejected($errorKey);
            }
        }
    }

    /**
     * @param ZipArchive $zip           開いたアーカイブ
     * @param string     $manifestBytes Module.json のバイト列
     * @param string     $errorKey      エラーキー
     *
     * @throws InvalidModuleArchive ファイルハッシュが一致しないとき
     */
    private function assertFileHashes(ZipArchive $zip, string $manifestBytes, string $errorKey): void
    {
        $listed = $this->listedFiles($manifestBytes, $errorKey);
        $actual = $this->actualFileHashes($zip, $errorKey);
        if (count($listed) !== count($actual)) {
            throw $this->rejected($errorKey);
        }

        foreach ($actual as $path => $digest) {
            if (! isset($listed[$path]) || ! hash_equals($listed[$path], $digest)) {
                throw $this->rejected($errorKey);
            }
        }
    }

    /**
     * @param string $manifestBytes Module.json のバイト列
     * @param string $errorKey      エラーキー
     * @return array<string, string>
     *
     * @throws InvalidModuleArchive Files が不正なとき
     */
    private function listedFiles(string $manifestBytes, string $errorKey): array
    {
        $decoded = json_decode($manifestBytes, true);
        if (! is_array($decoded) || ! isset($decoded['files']) || ! is_array($decoded['files'])) {
            throw $this->rejected($errorKey);
        }

        $listed = [];
        foreach ($decoded['files'] as $path => $digest) {
            $listedPath = $this->requireListedPath($path, $digest, $errorKey);
            $listed[$listedPath] = $digest;
        }

        return $listed;
    }

    /**
     * @param mixed  $path     Files のキー
     * @param mixed  $digest   Files の値
     * @param string $errorKey エラーキー
     *
     * @throws InvalidModuleArchive パスまたはダイジェストが不正なとき
     */
    private function requireListedPath(mixed $path, mixed $digest, string $errorKey): string
    {
        if (! is_string($path) || ! is_string($digest) || preg_match('/\Asha256:[a-f0-9]{64}\z/', $digest) !== 1) {
            throw $this->rejected($errorKey);
        }

        if ($path === 'module.json' || $path === 'signature.sig') {
            throw $this->rejected($errorKey);
        }

        return $path;
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     * @return array<string, string>
     *
     * @throws InvalidModuleArchive エントリを読めないとき
     */
    private function actualFileHashes(ZipArchive $zip, string $errorKey): array
    {
        $actual = [];
        $total = 0;
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);
            if (! is_string($name) || $this->isMetaEntry($name)) {
                continue;
            }

            $content = $zip->getFromIndex($index);
            if (! is_string($content)) {
                throw $this->rejected($errorKey);
            }

            $size = strlen($content);
            if ($size > ModuleArchiveConstraints::MAX_ENTRY_UNCOMPRESSED_BYTES) {
                throw $this->rejected($errorKey);
            }

            $total += $size;
            if ($total > ModuleArchiveConstraints::MAX_UNCOMPRESSED_BYTES) {
                throw $this->rejected($errorKey);
            }

            $actual[$name] = 'sha256:'.hash('sha256', $content);
        }

        return $actual;
    }

    /**
     * @param string $name Zip エントリ名
     */
    private function isMetaEntry(string $name): bool
    {
        return $name === 'module.json' || $name === 'signature.sig' || str_ends_with($name, '/');
    }

    /**
     * 完全性が合わないときのエラー
     *
     * @param string $errorKey エラーキー
     */
    private function rejected(string $errorKey): InvalidModuleArchive
    {
        return new InvalidModuleArchive([
            $errorKey => [__('admin.ui.modules.errors.archiveRejected')],
        ]);
    }
}
