<?php

declare(strict_types=1);

namespace Tests\Support;

use FilesystemIterator;
use JsonException;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use ZipArchive;

/**
 * Feature テスト用の最小モジュール zip 生成
 */
final class ModuleZipFactory
{
    /**
     * Unit・Feature・fixture を署名済み zip に追加する
     *
     * @param string $zipPath 署名済み zip
     * @param string $key     モジュールキー
     */
    public static function withTests(string $zipPath, string $key): string
    {
        $directory = str($key)->studly()->toString();
        $zip = new ZipArchive;
        $zip->open($zipPath);
        try {
            foreach (['Unit', 'Feature'] as $suite) {
                $source = "<?php\nnamespace App\\Modules\\{$directory}\\Tests\\{$suite};\n"
                    ."final class Bundled{$suite}Test extends \\PHPUnit\\Framework\\TestCase {\n"
                    .'public function test_bundled(): void { self::assertTrue(true); }'."\n}\n";
                $zip->addFromString($directory.'/Tests/'.$suite.'/Bundled'.$suite.'Test.php', $source);
            }
            $zip->addFromString($directory.'/Tests/Fixtures/sample.json', '{"value":"fixture"}');
            self::seal($zip);
        } finally {
            $zip->close();
        }

        return $zipPath;
    }

    /**
     * ランタイム探索用の最小モジュールを配置する
     *
     * @param string $key モジュールキー
     */
    public static function placeMinimalDirectory(string $key): void
    {
        $zipPath = self::minimalZip($key);
        $zip = new ZipArchive;
        $zip->open($zipPath);
        $directory = str($key)->studly()->toString();
        try {
            $zip->extractTo(app_path('Modules'), [$directory.'/'.$directory.'ServiceProvider.php']);
        } finally {
            $zip->close();
            unlink($zipPath);
        }
    }

    /**
     * 最小 ServiceProvider 付き zip を生成する
     *
     * @param string       $key          モジュールキー
     * @param string       $version      Manifest version
     * @param list<string> $dependencies 依存モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function minimalZip(
        string $key,
        string $version = '1.0.0',
        array $dependencies = [],
    ): string {
        $directory = str($key)->studly()->toString();
        $provider = <<<PHP
<?php

declare(strict_types=1);

namespace App\\Modules\\{$directory};

use Illuminate\\Support\\ServiceProvider;

class {$directory}ServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void {}
}

PHP;

        $manifest = json_encode([
            'key' => $key,
            'version' => $version,
            'minCoreVersion' => '2.0.0',
            'dependencies' => array_values($dependencies),
        ], JSON_THROW_ON_ERROR);

        $temp = tempnam(sys_get_temp_dir(), 'shocotte-module-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        $zip->addFromString('module.json', $manifest);
        $zip->addFromString("{$directory}/{$directory}ServiceProvider.php", $provider);
        self::seal($zip);
        $zip->close();

        return $zipPath;
    }

    /**
     * module.json だけの zip（manifest 検証用）
     *
     * @param string       $key          モジュールキー
     * @param string       $version      Manifest version
     * @param list<string> $dependencies 依存モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function manifestOnlyZip(
        string $key,
        string $version = '1.0.0',
        array $dependencies = [],
    ): string {
        $manifest = json_encode([
            'key' => $key,
            'version' => $version,
            'minCoreVersion' => '2.0.0',
            'dependencies' => $dependencies,
        ], JSON_THROW_ON_ERROR);

        $temp = tempnam(sys_get_temp_dir(), 'shocotte-module-manifest-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        $zip->addFromString('module.json', $manifest);
        self::seal($zip);
        $zip->close();

        return $zipPath;
    }

    /**
     * module.json 無しの不正 zip
     */
    public static function zipWithoutManifest(): string
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-module-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        $zip->addFromString('README.txt', 'invalid');
        $zip->close();

        return $zipPath;
    }

    /**
     * 納品用外袋 zip（ルートに module.json が無く、直下に *.zip がある）
     */
    public static function outerBagZip(): string
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-outer-bag-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create outer bag zip.');
        }

        $zip->addFromString('README.txt', 'Unpack and upload rbac.zip then ec.zip.');
        $zip->addFromString('rbac.zip', 'placeholder');
        $zip->addFromString('ec.zip', 'placeholder');
        $zip->close();

        return $zipPath;
    }

    /**
     * 最小 Provider に加え lang/{locale}/admin.php を含む zip を生成する
     *
     * @param string               $key          モジュールキー
     * @param array<string, array> $langByLocale Locale => admin 断片配列
     * @param string               $version      Manifest version
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function zipWithAdminLang(
        string $key,
        array $langByLocale,
        string $version = '1.0.0',
    ): string {
        $directory = str($key)->studly()->toString();
        $provider = <<<PHP
<?php

declare(strict_types=1);

namespace App\\Modules\\{$directory};

use Illuminate\\Support\\ServiceProvider;

class {$directory}ServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void {}
}

PHP;

        $manifest = json_encode([
            'key' => $key,
            'version' => $version,
            'minCoreVersion' => '2.0.0',
            'dependencies' => [],
        ], JSON_THROW_ON_ERROR);

        $temp = tempnam(sys_get_temp_dir(), 'shocotte-module-lang-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        $zip->addFromString('module.json', $manifest);
        $zip->addFromString("{$directory}/{$directory}ServiceProvider.php", $provider);

        foreach ($langByLocale as $locale => $overlay) {
            if (! is_string($locale) || $locale === '' || ! is_array($overlay)) {
                continue;
            }

            $exported = var_export($overlay, true);
            $php = "<?php\n\ndeclare(strict_types=1);\n\nreturn {$exported};\n";
            $zip->addFromString("{$directory}/lang/{$locale}/admin.php", $php);
        }

        self::seal($zip);
        $zip->close();

        return $zipPath;
    }

    /**
     * モジュールディレクトリはあるが Provider クラスが無い zip
     *
     * @param string $key     モジュールキー
     * @param string $version Manifest version
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function directoryWithoutProvider(string $key, string $version = '1.0.0'): string
    {
        $directory = str($key)->studly()->toString();
        $manifest = json_encode([
            'key' => $key,
            'version' => $version,
            'minCoreVersion' => '2.0.0',
            'dependencies' => [],
        ], JSON_THROW_ON_ERROR);

        $temp = tempnam(sys_get_temp_dir(), 'shocotte-module-noprovider-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        $zip->addFromString('module.json', $manifest);
        $zip->addFromString("{$directory}/marker.txt", 'new');
        self::seal($zip);
        $zip->close();

        return $zipPath;
    }

    /**
     * 署名ファイルの無い zip
     *
     * @param string $key モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function minimalZipWithoutSignature(string $key): string
    {
        $zipPath = self::minimalZip($key);
        $zip = self::openExisting($zipPath);
        $zip->deleteName('signature.sig');
        $zip->close();

        return $zipPath;
    }

    /**
     * files だけ書き換えて署名を更新しない zip
     *
     * @param string $key モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function minimalZipWithRewrittenFiles(string $key): string
    {
        $zipPath = self::minimalZip($key);
        $zip = self::openExisting($zipPath);
        $raw = $zip->getFromName('module.json');
        if (! is_string($raw)) {
            throw new RuntimeException('module.json is missing.');
        }

        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($decoded) || ! isset($decoded['files']) || ! is_array($decoded['files'])) {
            throw new RuntimeException('module.json files are missing.');
        }

        $path = array_key_first($decoded['files']);
        if (! is_string($path)) {
            throw new RuntimeException('module.json files are empty.');
        }

        $decoded['files'][$path] = 'sha256:'.str_repeat('ab', 32);
        $encoded = json_encode($decoded, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $zip->deleteName('module.json');
        $zip->addFromString('module.json', $encoded);
        $zip->close();

        return $zipPath;
    }

    /**
     * PHP と files を更新し、署名は古いままの zip
     *
     * @param string $key モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function minimalZipWithRetargetedPayload(string $key): string
    {
        $zipPath = self::minimalZip($key);
        $zip = self::openExisting($zipPath);
        $directory = str($key)->studly()->toString();
        $payloadPath = "{$directory}/{$directory}ServiceProvider.php";
        $payload = $zip->getFromName($payloadPath);
        $raw = $zip->getFromName('module.json');
        if (! is_string($payload) || ! is_string($raw)) {
            throw new RuntimeException('Signed entries are missing.');
        }

        $payload .= ' ';
        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($decoded) || ! isset($decoded['files']) || ! is_array($decoded['files'])) {
            throw new RuntimeException('module.json files are missing.');
        }

        $decoded['files'][$payloadPath] = 'sha256:'.hash('sha256', $payload);
        $encoded = json_encode($decoded, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $zip->deleteName($payloadPath);
        $zip->addFromString($payloadPath, $payload);
        $zip->deleteName('module.json');
        $zip->addFromString('module.json', $encoded);
        $zip->close();

        return $zipPath;
    }

    /**
     * files に無いファイルを足した zip
     *
     * @param string $key モジュールキー
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function minimalZipWithUnlistedFile(string $key): string
    {
        $zipPath = self::minimalZip($key);
        $zip = self::openExisting($zipPath);
        $zip->addFromString('extra.txt', 'x');
        $zip->close();

        return $zipPath;
    }

    /**
     * module.json に files を書いて署名する
     *
     * @param ZipArchive $zip まだ閉じていないアーカイブ
     *
     * @throws JsonException   Manifest JSON 生成失敗時
     * @throws RuntimeException エントリを読めないとき
     */
    private static function seal(ZipArchive $zip): void
    {
        $raw = $zip->getFromName('module.json');
        if (! is_string($raw)) {
            throw new RuntimeException('module.json is missing before seal.');
        }

        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($decoded)) {
            throw new RuntimeException('module.json is invalid before seal.');
        }

        $files = [];
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);
            if (! is_string($name) || $name === 'module.json' || $name === 'signature.sig' || str_ends_with($name, '/')) {
                continue;
            }

            $content = $zip->getFromIndex($index);
            if (! is_string($content)) {
                throw new RuntimeException('Unable to read zip entry.');
            }

            $files[$name] = 'sha256:'.hash('sha256', $content);
        }

        ksort($files);
        $decoded['files'] = $files;
        $encoded = json_encode($decoded, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $zip->deleteName('module.json');
        $zip->addFromString('module.json', $encoded);
        $zip->deleteName('signature.sig');
        $zip->addFromString('signature.sig', ModuleArchiveTestSigner::sign($encoded));
    }

    /**
     * @param string $zipPath Zip 絶対パス
     *
     * @throws RuntimeException Zip を開けないとき
     */
    private static function openExisting(string $zipPath): ZipArchive
    {
        $zip = new ZipArchive;
        if ($zip->open($zipPath) !== true) {
            throw new RuntimeException('Unable to open module zip.');
        }

        return $zip;
    }

    /**
     * app/Modules 配下の展開先を削除する
     *
     * @param string $key モジュールキー
     */
    public static function removeInstalledDirectory(string $key): void
    {
        $directory = app_path('Modules/'.str($key)->studly()->toString());
        if (is_dir($directory)) {
            $iterator = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($directory, FilesystemIterator::SKIP_DOTS),
                RecursiveIteratorIterator::CHILD_FIRST,
            );
            foreach ($iterator as $item) {
                if ($item->isDir()) {
                    rmdir($item->getPathname());
                } else {
                    unlink($item->getPathname());
                }
            }
            rmdir($directory);
        }
    }
}
