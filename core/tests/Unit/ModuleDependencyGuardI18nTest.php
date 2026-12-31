<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Domain\Module\Services\ModuleDependencyGuard;
use App\Models\Module;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use JsonException;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/**
 * 依存拒否メッセージが管理 locale の辞書になること
 */
final class ModuleDependencyGuardI18nTest extends TestCase
{
    use RefreshDatabase;

    /**
     * ja では依存拒否が日本語
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_assert_no_enabled_dependents_uses_japanese_when_locale_ja(): void
    {
        app()->setLocale('ja');
        $this->seedInstalled('rbac', true, []);
        $this->seedInstalled('ec', true, ['rbac']);

        try {
            $this->app->make(ModuleDependencyGuard::class)->assertNoEnabledDependents('rbac');
            $this->fail('Expected ModuleLifecycleStateConflict');
        } catch (ModuleLifecycleStateConflict $exception) {
            $message = $exception->errors['dependencies'][0] ?? '';
            $this->assertStringContainsString('有効なモジュールが依存', $message);
            $this->assertStringContainsString('ec', $message);
            $this->assertStringNotContainsString('required by another enabled', $message);
        }
    }

    /**
     * en では依存拒否が英語
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_assert_no_enabled_dependents_uses_english_when_locale_en(): void
    {
        app()->setLocale('en');
        $this->seedInstalled('rbac', true, []);
        $this->seedInstalled('ec', true, ['rbac']);

        try {
            $this->app->make(ModuleDependencyGuard::class)->assertNoEnabledDependents('rbac');
            $this->fail('Expected ModuleLifecycleStateConflict');
        } catch (ModuleLifecycleStateConflict $exception) {
            $message = $exception->errors['dependencies'][0] ?? '';
            $this->assertStringContainsString('required by another enabled module', $message);
            $this->assertStringContainsString('ec', $message);
        }
    }

    /**
     * @param  string       $key          モジュールキー
     * @param  boolean      $enabled      Enabled にするか
     * @param  list<string> $dependencies Manifest dependencies
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    private function seedInstalled(string $key, bool $enabled, array $dependencies): void
    {
        $zipPath = ModuleZipFactory::manifestOnlyZip($key, '1.0.0', $dependencies);
        $relative = 'modules/'.$key.'-i18n-test.zip';
        $absolute = storage_path('app/'.$relative);
        File::ensureDirectoryExists(dirname($absolute));
        File::copy($zipPath, $absolute);
        @unlink($zipPath);

        Module::query()->updateOrCreate(
            ['key' => $key],
            [
                'bundled' => false,
                'installed' => true,
                'enabled' => $enabled,
                'version' => '1.0.0',
                'archive_path' => $relative,
            ],
        );
    }
}
