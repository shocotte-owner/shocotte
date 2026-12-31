<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\ThemeBuild\Services\TopHtmlCssValidationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Process;
use RuntimeException;
use Tests\TestCase;

/**
 * TOP 本文の保存前 CSS 検証
 */
final class TopHtmlCssValidationServiceTest extends TestCase
{
    use RefreshDatabase;

    /** 本文とテーマはコマンドへ展開せず標準入力で渡す */
    public function test_passes_fragments_and_destination_theme_via_stdin(): void
    {
        Process::fake(['*' => Process::result(output: '{"violations":[]}')]);
        $bodies = ['ja' => '<p class="flex">`code` ${name}</p>', 'en' => '<p class="md:grid">English</p>'];
        $errors = $this->app->make(TopHtmlCssValidationService::class)->validateAdminSettings([
            'active_theme' => 'journal',
            'top_sections' => json_encode([['id' => 'a', 'type' => 'html', 'bodyHtml' => $bodies]], JSON_THROW_ON_ERROR),
        ], new SettingSnapshot(['active_theme' => 'default']));

        self::assertSame([], $errors);
        Process::assertRan(function (PendingProcess $process) use ($bodies): bool {
            $input = json_decode((string) $process->input, true, 512, JSON_THROW_ON_ERROR);

            return $input['slug'] === 'journal'
                && is_array($input['fragments'])
                && count($input['fragments']) === 2
                && $input['fragments'][0]['sectionId'] === 'a'
                && $input['fragments'][0]['locale'] === 'ja'
                && $input['fragments'][0]['html'] === $bodies['ja']
                && $input['fragments'][1]['locale'] === 'en'
                && $input['fragments'][1]['html'] === $bodies['en']
                && is_array($process->command)
                && ! str_contains(implode(' ', $process->command), '${name}');
        });
    }

    /** 不足 class はセクションと言語のキーで返す */
    public function test_maps_missing_classes_to_section_and_locale_keys(): void
    {
        Process::fake(['*' => Process::result(output: json_encode([
            'violations' => [
                ['sectionId' => 'hero', 'locale' => 'ja', 'classes' => ['only-live-top']],
                ['sectionId' => 'hero', 'locale' => 'en', 'classes' => ['md:flxe']],
            ],
        ], JSON_THROW_ON_ERROR))]);

        $errors = $this->app->make(TopHtmlCssValidationService::class)->validateAdminSettings([
            'top_sections' => json_encode([
                ['id' => 'hero', 'type' => 'html', 'bodyHtml' => [
                    'ja' => '<p class="only-live-top">ja</p>',
                    'en' => '<p class="md:flxe">en</p>',
                ]],
            ], JSON_THROW_ON_ERROR),
        ], new SettingSnapshot([]));

        self::assertSame([
            'top_sections.hero.ja' => [__('admin.settings_validation.top_sections_css_invalid_at', [
                'section' => 'hero',
                'locale' => 'ja',
                'classes' => 'only-live-top',
            ])],
            'top_sections.hero.en' => [__('admin.settings_validation.top_sections_css_invalid_at', [
                'section' => 'hero',
                'locale' => 'en',
                'classes' => 'md:flxe',
            ])],
        ], $errors);
    }

    /** 本文を変更しない保存や class のない本文では外部プロセスを起動しない */
    public function test_skips_unrelated_settings_and_plain_html(): void
    {
        Process::fake();
        $service = $this->app->make(TopHtmlCssValidationService::class);
        $snapshot = new SettingSnapshot([]);
        self::assertSame([], $service->validateAdminSettings(['top_meta_title' => 'title'], $snapshot));
        self::assertSame([], $service->validateAdminSettings([
            'top_sections' => '[{"id":"a","type":"html","bodyHtml":"<p>text</p>"}]',
        ], $snapshot));
        Process::assertNothingRan();
    }

    /** CLI の異常終了・不正な結果を保存可能として扱わない */
    public function test_rejects_failed_or_malformed_validation_results(): void
    {
        $settings = ['top_sections' => '[{"id":"a","type":"html","bodyHtml":"<p class=\"flex\">x</p>"}]'];
        foreach ([
            Process::result(exitCode: 1),
            Process::result(output: 'invalid'),
            Process::result(output: '[]'),
            Process::result(output: '{"violations":[{"sectionId":"a","locale":"ja","classes":[123]}]}'),
        ] as $result) {
            Process::fake(['*' => $result]);
            $errors = $this->app->make(TopHtmlCssValidationService::class)->validateAdminSettings($settings, new SettingSnapshot([]));
            self::assertArrayHasKey('top_sections', $errors);
        }
    }

    /** 起動時やタイムアウトの例外では内部情報を返さず保存を拒否する */
    public function test_rejects_process_exceptions_without_exposing_internal_details(): void
    {
        Process::fake(function (): never {
            throw new RuntimeException('/private/web/validation failed');
        });
        $errors = $this->app->make(TopHtmlCssValidationService::class)->validateAdminSettings([
            'top_sections' => '[{"id":"a","type":"html","bodyHtml":"<p class=\"flex\">x</p>"}]',
        ], new SettingSnapshot([]));

        self::assertSame(['top_sections' => [__('admin.settings_validation.top_sections_css_unavailable')]], $errors);
        self::assertStringNotContainsString('/private/', implode(' ', $errors['top_sections']));
    }

    /** テーマの tokens.css が無いときはテーマ名を含むエラーにする */
    public function test_reports_missing_theme_tokens_with_theme_name(): void
    {
        Process::fake(['*' => Process::result(
            errorOutput: 'SHOCOTTE_TOP_HTML_CSS_THEME_TOKENS_MISSING:vanished',
            exitCode: 1,
        )]);
        $errors = $this->app->make(TopHtmlCssValidationService::class)->validateAdminSettings([
            'active_theme' => 'vanished',
            'top_sections' => '[{"id":"a","type":"html","bodyHtml":"<p class=\"flex\">x</p>"}]',
        ], new SettingSnapshot([]));

        self::assertSame(['top_sections' => [__('admin.settings_validation.top_sections_css_theme_missing', [
            'theme' => 'vanished',
        ])]], $errors);
    }
}
