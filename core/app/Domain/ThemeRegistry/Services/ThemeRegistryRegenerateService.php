<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Services;

use App\Support\ThemeWebPath;
use Symfony\Component\Process\Process;

/**
 * theme registry 生成 CLI を実行する
 */
final class ThemeRegistryRegenerateService
{
    private const int OUTPUT_LIMIT = 8000;

    /**
     * registry 生成コマンドを実行する
     *
     * @param  string|null $webPath Web ディレクトリ（省略時は設定から解決）
     * @return array{0: bool, 1: string} 成功可否と出力
     */
    public function run(?string $webPath = null): array
    {
        $resolvedWebPath = $webPath ?? ThemeWebPath::resolve();
        $command = trim((string) config('shocotte.theme.import_registry_command', ''));
        if ($command === '' || $resolvedWebPath === '' || ! is_dir($resolvedWebPath)) {
            return [true, ''];
        }

        $process = Process::fromShellCommandline($command, $resolvedWebPath, null, null, 120);
        $process->run();
        $output = $this->tailOutput($process->getOutput().$process->getErrorOutput());

        return [$process->isSuccessful(), $output];
    }

    /**
     * ログ末尾を API 応答用に切り詰める
     *
     * @param  string $output コマンド出力
     */
    private function tailOutput(string $output): string
    {
        if (strlen($output) <= self::OUTPUT_LIMIT) {
            return $output;
        }

        return '...(truncated)...'.substr($output, -self::OUTPUT_LIMIT);
    }
}
