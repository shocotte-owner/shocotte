<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use Illuminate\Testing\TestResponse;

/**
 * テーマデモの公開面 ja/en を検証する補助
 */
trait ThemeDemoPublicI18nAssertions
{
    /**
     * 訪問者 Cookie 付き GET
     *
     * @param string $uri    リクエスト URI
     * @param string $locale Cookie locale
     */
    protected function getJsonWithVisitorLocale(string $uri, string $locale): TestResponse
    {
        return $this->call(
            'GET',
            $uri,
            [],
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /**
     * TOP の html セクションは翻訳文以外のタグ・属性・リンク・メディア・動作を ja と en で揃える
     *
     * @param string $theme           失敗時に表示するテーマ名
     * @param string $topSectionsJson TOP セクション設定（top_sections）の JSON
     */
    protected function assertTopSectionHtmlHasEquivalentLocaleStructure(
        string $theme,
        string $topSectionsJson,
    ): void {
        $topSections = json_decode($topSectionsJson, true, 512, JSON_THROW_ON_ERROR);
        foreach ($topSections as $section) {
            if (! isset($section['bodyHtml'])) {
                continue;
            }

            self::assertSame(
                $this->htmlElementSignature($section['bodyHtml']['ja']),
                $this->htmlElementSignature($section['bodyHtml']['en']),
                $theme.' '.$section['id'].' has locale-specific structural differences.',
            );
        }
    }

    /**
     * HTML から表示文言を除き、要素と属性だけを比較可能な形へする
     *
     * locale ごとに分けた SVG の id 接尾辞だけは同一として扱う。
     *
     * @param string $html 検査する HTML
     * @return list<string>
     */
    private function htmlElementSignature(string $html): array
    {
        preg_match_all('/<(?!\/|!)([^>]+)>/s', $html, $matches);

        return array_map(
            static function (string $tag): string {
                $tag = preg_replace('/-en(?=["#)])/', '', $tag) ?? $tag;

                return preg_replace('/\s+/', ' ', trim($tag)) ?? trim($tag);
            },
            $matches[1],
        );
    }
}
