<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\ModuleManifest;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Support\ModuleKey;
use Illuminate\Support\ServiceProvider;
use ZipArchive;

/**
 * module.json の読取と検証
 */
final class ModuleManifestValidator
{
    /**
     * zip 内の module.json を読み検証する
     *
     * @param string $zipAbsolutePath Zip 絶対パス
     *
     * @throws InvalidModuleArchive 検証失敗時
     */
    public function readFromZip(string $zipAbsolutePath): ModuleManifest
    {
        $zip = new ZipArchive;
        if ($zip->open($zipAbsolutePath) !== true) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.unableToOpenArchive')],
            ]);
        }

        try {
            $raw = $zip->getFromName('module.json');
            if ($raw === false) {
                throw new InvalidModuleArchive([
                    'file' => [__('admin.ui.modules.errors.manifestMissing')],
                ]);
            }

            return $this->parseJson($raw);
        } finally {
            $zip->close();
        }
    }

    /**
     * JSON 文字列を manifest に変換する
     *
     * @param string $raw Module.json 本文
     *
     * @throws InvalidModuleArchive 検証失敗時
     */
    public function parseJson(string $raw): ModuleManifest
    {
        $decoded = json_decode($raw, true);
        if (! is_array($decoded)) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.manifestInvalidJson')],
            ]);
        }

        $errors = [];
        $key = $this->validatedKey($decoded, $errors);
        $version = $this->validatedVersion($decoded, $errors);
        $minCoreVersion = $this->validatedMinCoreVersion($decoded, $errors);
        $dependencyKeys = $this->validatedDependencies($decoded, $errors);

        if ($errors !== []) {
            throw new InvalidModuleArchive($errors);
        }

        $this->assertCoreVersionCompatible($minCoreVersion);

        return new ModuleManifest(
            key: $key,
            version: $version,
            minCoreVersion: $minCoreVersion,
            dependencies: $dependencyKeys,
        );
    }

    /**
     * zip 展開後に Provider クラスが存在するか検証する
     *
     * @param string $key モジュールキー
     *
     * @throws InvalidModuleArchive Provider が無い場合
     */
    public function assertProviderExists(string $key): void
    {
        $provider = ModuleKey::serviceProviderClass($key);
        if (! class_exists($provider, true) || ! is_subclass_of($provider, ServiceProvider::class)) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.providerMissing')],
            ]);
        }
    }

    /**
     * @param array<string, mixed>        $decoded Manifest 配列
     * @param array<string, list<string>> $errors  エラー蓄積先
     */
    private function validatedKey(array $decoded, array &$errors): string
    {
        $key = $decoded['key'] ?? null;
        if (! is_string($key) || ! ModuleKey::isValid($key)) {
            $errors['key'][] = (string) __('admin.ui.modules.errors.manifestKeyInvalid');

            return '';
        }

        return $key;
    }

    /**
     * @param array<string, mixed>        $decoded Manifest 配列
     * @param array<string, list<string>> $errors  エラー蓄積先
     */
    private function validatedVersion(array $decoded, array &$errors): string
    {
        $version = $decoded['version'] ?? null;
        if (! is_string($version) || $version === '') {
            $errors['version'][] = (string) __('admin.ui.modules.errors.manifestVersionRequired');

            return '';
        }

        return $version;
    }

    /**
     * @param array<string, mixed>        $decoded Manifest 配列
     * @param array<string, list<string>> $errors  エラー蓄積先
     */
    private function validatedMinCoreVersion(array $decoded, array &$errors): ?string
    {
        $minCoreVersion = $decoded['minCoreVersion'] ?? null;
        if ($minCoreVersion === null) {
            return null;
        }

        if (! is_string($minCoreVersion) || $minCoreVersion === '') {
            $errors['minCoreVersion'][] = (string) __('admin.ui.modules.errors.manifestMinCoreVersionInvalid');

            return null;
        }

        return $minCoreVersion;
    }

    /**
     * @param array<string, mixed>        $decoded Manifest 配列
     * @param array<string, list<string>> $errors  エラー蓄積先
     * @return list<string>
     */
    private function validatedDependencies(array $decoded, array &$errors): array
    {
        $dependencies = $decoded['dependencies'] ?? [];
        if (! is_array($dependencies)) {
            $errors['dependencies'][] = (string) __('admin.ui.modules.errors.manifestDependenciesNotArray');

            return [];
        }

        $dependencyKeys = [];
        foreach ($dependencies as $index => $dependency) {
            if (! is_string($dependency) || ! ModuleKey::isValid($dependency)) {
                $errors['dependencies'][] = (string) __('admin.ui.modules.errors.manifestDependencyInvalid', [
                    'index' => (string) $index,
                ]);
            } else {
                $dependencyKeys[] = $dependency;
            }
        }

        return $dependencyKeys;
    }

    /**
     * @param string|null $minCoreVersion Manifest の minCoreVersion
     *
     * @throws InvalidModuleArchive Core バージョン不足時
     */
    private function assertCoreVersionCompatible(?string $minCoreVersion): void
    {
        if ($minCoreVersion === null) {
            return;
        }

        $coreVersion = (string) config('shocotte.modules.core_version', '0.0.0');
        if (version_compare($coreVersion, $minCoreVersion, '<')) {
            throw new InvalidModuleArchive([
                'minCoreVersion' => [__('admin.ui.modules.errors.coreVersionTooLow')],
            ]);
        }
    }
}
