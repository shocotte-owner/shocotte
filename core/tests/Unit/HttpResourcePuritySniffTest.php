<?php

declare(strict_types=1);

namespace Tests\Unit;

use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * PHPCS の HTTP Resource 責務規則
 */
final class HttpResourcePuritySniffTest extends TestCase
{
    /** 禁止依存、query/I/O、入力変更を検出する */
    public function test_detects_forbidden_resource_responsibilities(): void
    {
        $process = $this->runPhpcs('ForbiddenResource.php');
        $output = $process->getOutput().$process->getErrorOutput();

        self::assertSame(1, $process->getExitCode(), $output);
        self::assertStringContainsString('Domain Actions/Services/Policies', $output);
        self::assertStringContainsString('through()', $output);
        self::assertStringContainsString('merge()', $output);
        self::assertStringContainsString('Article::query()', $output);
        self::assertStringContainsString('Storage::get()', $output);
    }

    /** DTO/Model の読取と Wire 変換、別 Resource 委譲を許可する */
    public function test_allows_resource_formatting_operations(): void
    {
        $process = $this->runPhpcs('AllowedResource.php');
        $output = $process->getOutput().$process->getErrorOutput();

        self::assertSame(0, $process->getExitCode(), $output);
    }

    /**
     * fixture に PHPCS を実行する
     *
     * @param  string $fixture Fixtures 配下の PHP ファイル名
     */
    private function runPhpcs(string $fixture): Process
    {
        $directory = __DIR__.'/../Fixtures/HttpResourceRules';
        $process = new Process([
            PHP_BINARY,
            base_path('vendor/bin/phpcs'),
            '--standard='.$directory.'/phpcs.xml',
            '--no-cache',
            $directory.'/'.$fixture,
        ]);
        $process->run();

        return $process;
    }
}
