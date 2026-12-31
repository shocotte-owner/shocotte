<?php

declare(strict_types=1);

namespace Tests\Unit;

use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * PHPStan の HTTP Resource 責務規則
 */
final class HttpResourcePurityRuleTest extends TestCase
{
    /** 禁止依存、query/I/O、入力変更を検出する */
    public function test_detects_forbidden_resource_responsibilities(): void
    {
        $process = $this->runPhpstan('ForbiddenResource.php');
        $output = $process->getOutput().$process->getErrorOutput();

        self::assertSame(1, $process->getExitCode(), $output);
        self::assertStringContainsString('shocotte.httpResourceDomainDependency', $output);
        self::assertStringContainsString('shocotte.httpResourceDomainCall', $output);
        self::assertStringContainsString('shocotte.httpResourceInputMutation', $output);
        self::assertStringContainsString('shocotte.httpResourcePersistence', $output);
        self::assertStringContainsString('shocotte.httpResourceIo', $output);
    }

    /** DTO/Model の読取と Wire 変換、別 Resource 委譲を許可する */
    public function test_allows_resource_formatting_operations(): void
    {
        $process = $this->runPhpstan('AllowedResource.php');
        $output = $process->getOutput().$process->getErrorOutput();

        self::assertSame(0, $process->getExitCode(), $output);
    }

    /**
     * fixture に PHPStan を実行する
     *
     * @param  string $fixture Fixtures 配下の PHP ファイル名
     */
    private function runPhpstan(string $fixture): Process
    {
        $file = __DIR__.'/../Fixtures/HttpResourceRules/'.$fixture;
        $process = new Process([
            PHP_BINARY,
            base_path('vendor/bin/phpstan'),
            'analyse',
            '--configuration='.base_path('phpstan.neon'),
            '--memory-limit=1G',
            '--no-progress',
            '--error-format=json',
            $file,
        ]);
        $process->run();

        return $process;
    }
}
