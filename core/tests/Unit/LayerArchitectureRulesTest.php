<?php

declare(strict_types=1);

namespace Tests\Unit;

use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * レイヤ逸脱を防ぐ PHPStan 規則（CODEX-14 系）
 */
final class LayerArchitectureRulesTest extends TestCase
{
    /** Domain の request() / Request Facade を検出する */
    public function test_detects_request_helper_in_domain(): void
    {
        $output = $this->analyse(
            'Domain/Locale/Services/ForbiddenRequestHelperService.php',
        );

        self::assertStringContainsString('shocotte.requestHelperInDomain', $output);
        self::assertStringContainsString('shocotte.requestFacadeInDomain', $output);
    }

    /** Controller の Domain Service 注入を検出し、Action のみは通す */
    public function test_detects_domain_service_in_controller(): void
    {
        $forbidden = $this->analyse(
            'Http/Controllers/Api/ForbiddenDomainServiceController.php',
        );
        self::assertStringContainsString('shocotte.domainServiceInController', $forbidden);

        $allowed = $this->runPhpstan(
            'Http/Controllers/Api/AllowedActionOnlyController.php',
        );
        self::assertSame(0, $allowed->getExitCode(), $allowed->getOutput().$allowed->getErrorOutput());
    }

    /** Action→Action 依存を検出し、Service 依存は通す */
    public function test_detects_action_depends_on_action(): void
    {
        $forbidden = $this->analyse(
            'Domain/Locale/Actions/ForbiddenActionDependsOnAction.php',
        );
        self::assertStringContainsString('shocotte.actionDependsOnAction', $forbidden);

        $allowed = $this->runPhpstan(
            'Domain/Locale/Actions/AllowedActionDependsOnService.php',
        );
        self::assertSame(0, $allowed->getExitCode(), $allowed->getOutput().$allowed->getErrorOutput());
    }

    /**
     * fixture 解析結果（失敗前提）の出力を返す
     *
     * @param string $fixture Fixtures/LayerRules 配下の相対パス
     */
    private function analyse(string $fixture): string
    {
        $process = $this->runPhpstan($fixture);
        $output = $process->getOutput().$process->getErrorOutput();
        self::assertSame(1, $process->getExitCode(), $output);

        return $output;
    }

    /**
     * fixture に PHPStan を実行する
     *
     * @param string $fixture Fixtures/LayerRules 配下の相対パス
     */
    private function runPhpstan(string $fixture): Process
    {
        $file = __DIR__.'/../Fixtures/LayerRules/'.$fixture;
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
