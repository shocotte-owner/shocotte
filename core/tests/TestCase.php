<?php

declare(strict_types=1);

namespace Tests;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Module\Services\InstalledModuleDiscovery;
use App\Domain\Module\Services\ModuleEnableService;
use App\Domain\Module\Services\ModuleInstallService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberEmailVerificationSettingKey;
use App\Models\Module;
use App\Models\Setting;
use App\Support\LocalDirectory;
use Database\Seeders\ModuleSeeder;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

/** アプリケーション共通のテスト基底クラス */
abstract class TestCase extends BaseTestCase
{
    /** {@inheritdoc} */
    public function createApplication(): Application
    {
        // 開発 .env の smtp/mailpit を PHPUnit に漏らさない（phpunit.xml と二重で固定）
        putenv('MAIL_MAILER=array');
        $_ENV['MAIL_MAILER'] = 'array';
        $_SERVER['MAIL_MAILER'] = 'array';

        self::isolateTestingStoragePath();

        $app = parent::createApplication();
        self::guardAgainstDevelopmentDatabase($app);
        self::guardAgainstDevelopmentStorage($app);
        $app['config']->set('mail.default', 'array');

        return $app;
    }

    /**
     * 開発 MySQL への接続を拒否する（RefreshDatabase より前に評価する）
     *
     * @param Application $app アプリケーション
     */
    private static function guardAgainstDevelopmentDatabase(Application $app): void
    {
        if (! $app->environment('testing')) {
            throw new RuntimeException(
                'PHPUnit は APP_ENV=testing で実行してください（make test を使用）。',
            );
        }

        $connection = (string) $app['config']->get('database.default');
        if ($connection !== 'sqlite') {
            $database = (string) $app['config']->get('database.connections.'.$connection.'.database');

            throw new RuntimeException(
                "PHPUnit は SQLite のみ許可です（接続: {$connection} / {$database}）。make test を使用してください。",
            );
        }
    }

    /**
     * 開発 storage（media volume）を PHPUnit から切り離す
     *
     * bootstrap/app.php が getenv('APP_STORAGE_PATH') を読む前に呼ぶ
     */
    private static function isolateTestingStoragePath(): void
    {
        $current = getenv('APP_STORAGE_PATH');
        $isolated = is_string($current) && $current !== ''
            ? $current
            : dirname(__DIR__).'/storage/framework/phpunit-app';

        if (! is_string($current) || $current === '') {
            putenv('APP_STORAGE_PATH='.$isolated);
            $_ENV['APP_STORAGE_PATH'] = $isolated;
            $_SERVER['APP_STORAGE_PATH'] = $isolated;
        }

        self::ensureTestingStorageSkeleton($isolated);
    }

    /**
     * 切り離した storage に Laravel が要求するディレクトリを作る
     *
     * @param string $root APP_STORAGE_PATH
     */
    private static function ensureTestingStorageSkeleton(string $root): void
    {
        foreach ([
            'app/public/media',
            'app/private',
            'framework/cache/data',
            'framework/sessions',
            'framework/testing',
            'framework/views',
            'logs',
        ] as $relative) {
            $dir = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $relative);
            if (! is_dir($dir) && ! mkdir($dir, 0777, true) && ! is_dir($dir)) {
                throw new RuntimeException('PHPUnit 用 storage を作成できません: '.$dir);
            }
        }
    }

    /**
     * 開発 Docker の storage / media volume への書き込みを拒否する
     *
     * @param Application $app アプリケーション
     */
    private static function guardAgainstDevelopmentStorage(Application $app): void
    {
        $used = self::normalizedPath($app->storagePath());
        $dev = self::normalizedPath($app->basePath('storage'));
        if ($used === $dev) {
            throw new RuntimeException(
                'PHPUnit は APP_STORAGE_PATH を開発 storage 以外にしてください（make test を使用）。',
            );
        }
    }

    /**
     * パスを比較用に正規化する
     *
     * @param string $path 絶対パス
     */
    private static function normalizedPath(string $path): string
    {
        $resolved = realpath($path);

        return $resolved === false ? rtrim($path, '/\\') : $resolved;
    }

    /** 会員メール確認を OFF（即ログイン前提のテスト用） */
    protected function disableMemberEmailVerification(): void
    {
        Setting::query()
            ->where('key', MemberEmailVerificationSettingKey::Enabled->value)
            ->update(['value' => '0']);
    }

    /** テーマ反映状態ファイルを削除する（Feature / Unit テストの隔離用） */
    protected function resetThemeReflectStorage(): void
    {
        $dir = storage_path('app/theme-reflect');
        if (is_dir($dir)) {
            LocalDirectory::removeRecursively($dir);
        }
    }

    /**
     * ディスク上に存在するモジュールを installed + enabled にする（M-0 ランタイム契約）
     *
     * @param string $key モジュールキー（例: rbac）
     */
    protected function enableInstalledModule(string $key): void
    {
        $this->seed(ModuleSeeder::class);

        $discovery = app(InstalledModuleDiscovery::class);
        $onDisk = in_array($key, $discovery->listKeys(), true);

        if (! $onDisk) {
            app(ModuleInstallService::class)->install($key);
        }

        $row = Module::query()->find($key);
        if ($row !== null && ! $row->installed && $onDisk) {
            $row->installed = true;
            $row->save();
        }

        $row = Module::query()->find($key);
        if ($row !== null && ! $row->enabled) {
            app(ModuleEnableService::class)->enable($key);
        }
    }

    /**
     * 公開多言語を ON にする（CMS 基本。site_settings）
     *
     * @param array<string, string> $values Site setting overrides for public locale keys
     */
    protected function enablePublicI18n(array $values = []): void
    {
        $writer = new SettingWriteService;
        $writer->ensureRegisteredKeysExist();
        $writer->saveValues(array_merge([
            PublicLocaleSettingKey::Enabled->value => '1',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
            PublicLocaleSettingKey::Primary->value => 'ja',
            PublicLocaleSettingKey::Fallback->value => 'ja',
        ], $values));
    }
}
