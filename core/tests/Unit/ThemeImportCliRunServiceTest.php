<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportCliRunService;
use App\Domain\ThemeImport\Services\ThemeImportViolationTranslator;
use ReflectionMethod;
use Tests\TestCase;

/** テーマ取込 CLI 出力の行分割 */
final class ThemeImportCliRunServiceTest extends TestCase
{
    /** 「先」を含む違反行を欠かさず取る */
    public function test_keeps_violation_line_containing_utf8_nel_byte(): void
    {
        $output = 'error: SHOCOTTE_VIOLATION:{"code":"i18n.ec_view_chrome_needs_product_ui","keyword":"送付先を登録・編集"}'."\n";

        $violations = $this->parseViolations($output);

        self::assertSame(
            ['SHOCOTTE_VIOLATION:{"code":"i18n.ec_view_chrome_needs_product_ui","keyword":"送付先を登録・編集"}'],
            $violations,
        );
        self::assertTrue(mb_check_encoding($violations[0], 'UTF-8'));
    }

    /** CR LF でも行を分ける */
    public function test_splits_crlf_lines(): void
    {
        $output = "error: first\r\nerror: second\r\n";

        self::assertSame(['first', 'second'], $this->parseViolations($output));
    }

    /**
     * 違反行を取り出す
     *
     * @param  string $output CLI 出力
     * @return list<string>
     */
    private function parseViolations(string $output): array
    {
        $service = new ThemeImportCliRunService(new ThemeImportViolationTranslator);
        $method = new ReflectionMethod(ThemeImportCliRunService::class, 'parseViolations');
        $parsed = $method->invoke($service, $output);

        self::assertIsArray($parsed);

        /** @var list<string> $parsed */
        return $parsed;
    }
}
