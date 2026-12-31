<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Services\ModuleOuterBagDetector;
use Illuminate\Contracts\Container\BindingResolutionException;
use JsonException;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** 外袋ヒューリスティック */
final class ModuleOuterBagDetectorTest extends TestCase
{
    /** ルート直下に *.zip があり module.json が無い外袋を検出する */
    public function test_detects_outer_bag_with_nested_zips(): void
    {
        $zipPath = ModuleZipFactory::outerBagZip();
        $detector = $this->app->make(ModuleOuterBagDetector::class);

        try {
            $this->assertTrue($detector->isOuterBag($zipPath));
        } finally {
            @unlink($zipPath);
        }
    }

    /** README のみは外袋ではない（汎用 manifest 欠落へ委ねる） */
    public function test_readme_only_zip_is_not_outer_bag(): void
    {
        $zipPath = ModuleZipFactory::zipWithoutManifest();
        $detector = $this->app->make(ModuleOuterBagDetector::class);

        try {
            $this->assertFalse($detector->isOuterBag($zipPath));
        } finally {
            @unlink($zipPath);
        }
    }

    /**
     * 正規モジュール zip は外袋ではない
     *
     * @throws JsonException|BindingResolutionException Manifest JSON 生成失敗時
     */
    public function test_valid_module_zip_is_not_outer_bag(): void
    {
        $zipPath = ModuleZipFactory::minimalZip('fixture-mod');
        $detector = $this->app->make(ModuleOuterBagDetector::class);

        try {
            $this->assertFalse($detector->isOuterBag($zipPath));
        } finally {
            @unlink($zipPath);
        }
    }
}
