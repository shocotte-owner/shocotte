<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ModuleKey;
use Illuminate\Support\ServiceProvider;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;
use ZipArchive;

/** 展開後のモジュール Provider が autoload されること */
final class ModuleInstallAutoloadTest extends TestCase
{
    private const string FIXTURE_KEY = 'autoload-fixture';

    /** zip 展開後に Provider が読める */
    public function test_extracted_module_provider_is_autoloadable(): void
    {
        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY);

        $zip = new ZipArchive;
        $this->assertTrue($zip->open($zipPath) === true);
        $zip->extractTo(app_path('Modules'));
        $zip->close();
        @unlink($zipPath);

        $provider = ModuleKey::serviceProviderClass(self::FIXTURE_KEY);
        $this->assertTrue(class_exists($provider, true));
        $this->assertTrue(is_subclass_of($provider, ServiceProvider::class));

        ModuleZipFactory::removeInstalledDirectory(self::FIXTURE_KEY);
    }
}
