<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\TopSectionsSettingKey;
use App\Support\ThemeWebPath;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * TOP 保存前に全言語の本文を公開 CSS の定義と照合する
 */
final readonly class TopHtmlCssValidationService
{
    /**
     * @param TopSectionsService $topSections TOP 本文の解析
     */
    public function __construct(private TopSectionsService $topSections) {}

    /**
     * TOP 本文の class が生成可能か検証する
     *
     * @param array<string, mixed> $settings 保存候補
     * @param SettingSnapshot      $snapshot 保存前の設定
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $key = TopSectionsSettingKey::Sections->value;
        if (! isset($settings[$key])) {
            return [];
        }

        $fragments = $this->topSections->htmlBodyFragmentsAllLocales((string) $settings[$key]);
        $hasClass = false;
        foreach ($fragments as $fragment) {
            if (str_contains($fragment['html'], 'class')) {
                $hasClass = true;
                break;
            }
        }
        if (! $hasClass) {
            return [];
        }

        $slug = (string) ($settings['active_theme'] ?? $snapshot->get('active_theme', 'default'));

        return $this->validateFragments($fragments, $slug);
    }

    /**
     * 成果物を変更しない CLI を実行し、運用者向けの検証結果へ変換する
     *
     * @param list<array{sectionId: string, locale: string, html: string}> $fragments 本文断片
     * @param string                                                       $slug      テーマ識別子
     * @return array<string, list<string>>
     */
    private function validateFragments(array $fragments, string $slug): array
    {
        $key = TopSectionsSettingKey::Sections->value;
        $unavailable = [$key => [__('admin.settings_validation.top_sections_css_unavailable')]];

        try {
            $webPath = ThemeWebPath::resolve();
            $result = Process::path($webPath)->timeout(30)
                ->input(json_encode(['slug' => $slug, 'fragments' => $fragments], JSON_THROW_ON_ERROR))
                ->run(['node', $webPath.'/node_modules/tsx/dist/cli.mjs', $webPath.'/scripts/validate-top-html-css.ts']);
            if (! $result->successful()) {
                return $this->errorsFromFailedProcess($result->errorOutput(), $slug, $unavailable);
            }

            $decoded = json_decode($result->output(), true, 512, JSON_THROW_ON_ERROR);
            if (
                ! is_array($decoded)
                || ! isset($decoded['violations'])
                || ! is_array($decoded['violations'])
                || ! array_is_list($decoded['violations'])
            ) {
                return $unavailable;
            }

            $errors = $this->errorsFromViolations($decoded['violations']);
        } catch (Throwable) {
            return $unavailable;
        }

        return $errors;
    }

    /**
     * CLI 失敗を運用者向けエラーへ変換する
     *
     * @param string                      $errorOutput CLI 標準エラー
     * @param string                      $slug        テーマ識別子
     * @param array<string, list<string>> $unavailable 汎用の利用不可エラー
     * @return array<string, list<string>>
     */
    private function errorsFromFailedProcess(string $errorOutput, string $slug, array $unavailable): array
    {
        $prefix = 'SHOCOTTE_TOP_HTML_CSS_THEME_TOKENS_MISSING:';
        if (str_contains($errorOutput, $prefix)) {
            $key = TopSectionsSettingKey::Sections->value;

            return [$key => [__('admin.settings_validation.top_sections_css_theme_missing', [
                'theme' => $slug,
            ])]];
        }

        return $unavailable;
    }

    /**
     * @param list<mixed> $violations CLI の violations
     * @return array<string, list<string>>
     */
    private function errorsFromViolations(array $violations): array
    {
        $errors = [];
        foreach ($violations as $violation) {
            $mapped = $this->errorFromViolation($violation);
            if ($mapped === null) {
                return [TopSectionsSettingKey::Sections->value => [__('admin.settings_validation.top_sections_css_unavailable')]];
            }

            $errors[$mapped['field']] = [$mapped['message']];
        }

        return $errors;
    }

    /**
     * @param  mixed $violation CLI の 1 件
     * @return array{field: string, message: string}|null
     */
    private function errorFromViolation(mixed $violation): ?array
    {
        if (! is_array($violation)) {
            return null;
        }

        $sectionId = $violation['sectionId'] ?? null;
        $locale = $violation['locale'] ?? null;
        $classes = $violation['classes'] ?? null;
        if (! is_string($sectionId) || $sectionId === '' || ! is_string($locale) || $locale === '') {
            return null;
        }

        if (! $this->isNonEmptyStringList($classes)) {
            return null;
        }

        return [
            'field' => TopSectionsSettingKey::Sections->value.'.'.$sectionId.'.'.$locale,
            'message' => __('admin.settings_validation.top_sections_css_invalid_at', [
                'section' => $sectionId,
                'locale' => $locale,
                'classes' => implode(', ', $classes),
            ]),
        ];
    }

    /**
     * @param  mixed $value 候補
     * @return ($value is list<string> ? true : false)
     */
    private function isNonEmptyStringList(mixed $value): bool
    {
        return is_array($value)
            && array_is_list($value)
            && $value !== []
            && count(array_filter($value, is_string(...))) === count($value);
    }
}
