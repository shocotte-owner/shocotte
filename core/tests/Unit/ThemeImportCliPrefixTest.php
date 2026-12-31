<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Enums\ThemeImportCliPrefix;
use JsonException;
use Tests\TestCase;

/** テーマ取込 CLI プレフィックス行 */
final class ThemeImportCliPrefixTest extends TestCase
{
    /** TOP セクション JSON を 1 行から取る */
    public function test_reads_top_sections_payload(): void
    {
        $json = '[{"id":"imported-html-1","type":"html","bodyHtml":"<p>x</p>"}]';
        $line = ThemeImportCliPrefix::TopSections->value.$json;

        self::assertSame($json, ThemeImportCliPrefix::TopSections->payloadJson($line));
    }

    /** 出力中の最初の TOP セクション行だけ使う */
    public function test_reads_first_top_sections_line_from_output(): void
    {
        $output = "Imported theme \"demo\" with 1 part(s):\n"
            ."  src/themes/demo/index.ts\n"
            .ThemeImportCliPrefix::TopSections->value."[]\n"
            .ThemeImportCliPrefix::TopSections->value."[{\"id\":\"later\"}]\n";

        self::assertSame(
            '[]',
            ThemeImportCliPrefix::TopSections->firstPayloadJson($output),
        );
    }

    /** violation プレフィックスは TOP 行として読まない */
    public function test_does_not_treat_violation_lines_as_top_sections(): void
    {
        $output = ThemeImportCliPrefix::Violation->value."{\"code\":\"import.no_recognized_parts\"}\n";

        self::assertNull(ThemeImportCliPrefix::TopSections->firstPayloadJson($output));
        self::assertSame(
            '{"code":"import.no_recognized_parts"}',
            ThemeImportCliPrefix::Violation->firstPayloadJson($output),
        );
    }

    /** 該当行が無ければ null */
    public function test_returns_null_when_prefix_is_absent(): void
    {
        self::assertNull(
            ThemeImportCliPrefix::TopSections->firstPayloadJson("Imported theme\n"),
        );
    }

    /** 警告プレフィックスの JSON をすべて取る */
    public function test_reads_all_warning_payloads(): void
    {
        $output = ThemeImportCliPrefix::Warning->value
            ."{\"code\":\"font.not_in_google_fonts\",\"family\":\"One\"}\n"
            .ThemeImportCliPrefix::Warning->value
            ."{\"code\":\"font.not_in_google_fonts\",\"family\":\"Two\"}\n";

        self::assertSame(
            [
                '{"code":"font.not_in_google_fonts","family":"One"}',
                '{"code":"font.not_in_google_fonts","family":"Two"}',
            ],
            ThemeImportCliPrefix::Warning->allPayloadJson($output),
        );
        self::assertNull(ThemeImportCliPrefix::Violation->firstPayloadJson($output));
    }

    /** プレフィックス直後で改行された JSON を切らずに読む */
    public function test_reads_pretty_printed_top_sections_json(): void
    {
        $pretty = <<<'JSON'
[
    {
        "id": "imported-html-1",
        "type": "html",
        "bodyHtml": "<section class=\"one\">本文</section>"
    }
]
JSON;
        $output = "Imported theme \"demo\" with 1 part(s):\n"
            .ThemeImportCliPrefix::TopSections->value.$pretty."\n"
            ."src/themes/demo/index.ts\n";

        self::assertSame(
            $pretty,
            ThemeImportCliPrefix::TopSections->firstPayloadJson($output),
        );
    }

    /**
     * JSON 文字列内の Unicode 改行でペイロードを切らない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_does_not_split_json_on_unicode_nel_inside_string(): void
    {
        $json = json_encode([
            [
                'id' => 'imported-html-1',
                'type' => 'html',
                'bodyHtml' => "<p>a\u{0085}b</p>",
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        $output = ThemeImportCliPrefix::TopSections->value.$json."\nImported extra\n";

        self::assertSame(
            $json,
            ThemeImportCliPrefix::TopSections->firstPayloadJson($output),
        );
    }
}
