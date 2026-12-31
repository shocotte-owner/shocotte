<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeImport\Enums\ThemeImportCliPrefix;
use Symfony\Component\Process\Process;

/**
 * テーマ取込 import CLI の実行と出力解析
 */
final class ThemeImportCliRunService
{
    private const int OUTPUT_LIMIT = 8000;

    /**
     * @param ThemeImportViolationTranslator $violationTranslator Violation 翻訳
     */
    public function __construct(
        private readonly ThemeImportViolationTranslator $violationTranslator,
    ) {}

    /**
     * import CLI を実行し、出力を解析する
     *
     * @param  string      $webPath     Web ルート
     * @param  string      $slug        テーマ slug
     * @param  string      $inputDir    部品一時 dir
     * @param  string|null $name        表示名
     * @param  string|null $description 説明
     * @return array{
     *     successful: bool,
     *     exitCode: int,
     *     rawOutput: string,
     *     output: string,
     *     violations: list<string>,
     *     warnings: list<string>,
     *     writtenPaths: list<string>
     * }
     */
    public function run(
        string $webPath,
        string $slug,
        string $inputDir,
        ?string $name,
        ?string $description,
    ): array {
        $command = $this->buildImportCommand($slug, $inputDir, $name, $description);
        $timeout = (int) config('shocotte.theme.import_timeout_seconds', 300);
        $process = Process::fromShellCommandline($command, $webPath, null, null, $timeout);
        $process->run();

        $rawOutput = $process->getOutput().$process->getErrorOutput();

        return [
            'successful' => $process->isSuccessful(),
            'exitCode' => $process->getExitCode() ?? 1,
            'rawOutput' => $rawOutput,
            'output' => $this->tailOutput($rawOutput),
            'violations' => $this->violationTranslator->translateList(
                $this->parseViolations($rawOutput),
            ),
            'warnings' => $this->violationTranslator->translateWarningList(
                $this->parseWarnings($rawOutput),
            ),
            'writtenPaths' => $this->parseWrittenPaths($rawOutput),
        ];
    }

    /**
     * import CLI コマンド文字列を組み立てる
     *
     * @param  string      $slug        テーマ slug
     * @param  string      $inputDir    入力ディレクトリ
     * @param  string|null $name        表示名
     * @param  string|null $description 説明
     */
    private function buildImportCommand(
        string $slug,
        string $inputDir,
        ?string $name,
        ?string $description,
    ): string {
        $template = (string) config('shocotte.theme.import_command',
            'npx tsx scripts/import-theme-from-html.ts --slug {slug} --input {input}{name}{description}',
        );

        $nameArg = $name !== null && trim($name) !== ''
            ? ' --name '.escapeshellarg(trim($name))
            : '';
        $descriptionArg = $description !== null && trim($description) !== ''
            ? ' --description '.escapeshellarg(trim($description))
            : '';

        return str_replace(
            ['{slug}', '{input}', '{name}', '{description}'],
            [
                escapeshellarg($slug),
                escapeshellarg($inputDir),
                $nameArg,
                $descriptionArg,
            ],
            $template,
        );
    }

    /**
     * CLI 出力から error: 行を violations として抽出する
     *
     * @param  string $output CLI 出力
     * @return list<string>
     */
    private function parseViolations(string $output): array
    {
        $violations = [];

        foreach ($this->cliLines($output) as $line) {
            if (preg_match('/^error:\s*(.+)$/', trim($line), $matches) === 1) {
                $violations[] = $matches[1];
            }
        }

        return $violations;
    }

    /**
     * CLI 出力から SHOCOTTE_WARNING 行を抽出する
     *
     * @param  string $output CLI 出力
     * @return list<string>
     */
    private function parseWarnings(string $output): array
    {
        $warnings = [];
        foreach (ThemeImportCliPrefix::Warning->allPayloadJson($output) as $json) {
            $warnings[] = ThemeImportCliPrefix::Warning->value.$json;
        }

        return $warnings;
    }

    /**
     * CLI 成功出力から書き込みパスを抽出する
     *
     * @param  string $output CLI 出力
     * @return list<string>
     */
    private function parseWrittenPaths(string $output): array
    {
        $paths = [];
        $capture = false;

        foreach ($this->cliLines($output) as $line) {
            $trimmed = trim($line);
            if (str_starts_with($trimmed, 'Imported theme "')) {
                $capture = true;

                continue;
            }

            if ($capture && str_starts_with($trimmed, 'src/themes/')) {
                $paths[] = $trimmed;
            }
        }

        return $paths;
    }

    /**
     * CLI 出力を改行で分ける
     *
     * `\R` はバイト 0x85 を改行とみなす。UTF-8 の「先」に含まれるため、違反文が欠ける。
     *
     * @param  string $output CLI 出力
     * @return list<string>
     */
    private function cliLines(string $output): array
    {
        $lines = preg_split("/\r\n|\n|\r/", $output);
        if (! is_array($lines)) {
            return [];
        }

        return $lines;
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
