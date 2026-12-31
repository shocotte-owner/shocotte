<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\PublicSite\Dto\TopSection;
use App\Domain\PublicSite\Enums\TopSectionType;
use App\Domain\PublicSite\ValueObjects\TopArticlesLimit;
use App\Enums\TopSectionsSettingKey;
use JsonException;

/**
 * TOP セクション JSON の解析・管理保存検証
 */
final readonly class TopSectionsService
{
    /**
     * @param TopSettingsTranslatableCodec $translatableCodec TOP translatable encode/decode
     * @param TopSectionsWireParser        $wireParser        Wire 復号
     */
    public function __construct(
        private TopSettingsTranslatableCodec $translatableCodec,
        private TopSectionsWireParser $wireParser,
    ) {}

    /**
     * 公開読取用。不正な行は捨て、読めた行だけ残す
     *
     * @param  string|null $json          保存された JSON
     * @param  string|null $visitorLocale 訪問者 locale（指定時は bodyHtml を解決）
     * @return list<TopSection>
     */
    public function parseLenient(?string $json, ?string $visitorLocale = null): array
    {
        return $this->wireParser->decode($json ?? '[]', $visitorLocale)['sections'];
    }

    /**
     * 管理画面保存時の設定検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings): array
    {
        $key = TopSectionsSettingKey::Sections->value;
        if (! array_key_exists($key, $settings)) {
            return [];
        }

        $decoded = $this->wireParser->decode((string) $settings[$key]);
        if ($decoded['errors'] === []) {
            return [];
        }

        return [$key => $decoded['errors']];
    }

    /**
     * 記事一覧セクションが含まれるか
     *
     * @param  list<TopSection> $sections セクション列
     */
    public function containsArticles(array $sections): bool
    {
        foreach ($sections as $section) {
            if ($section->type === TopSectionType::Articles) {
                return true;
            }
        }

        return false;
    }

    /**
     * articles セクションの表示件数（複数あるときは最大。無ければ既定）
     *
     * @param  list<TopSection> $sections セクション列
     */
    public function articlesDisplayLimit(array $sections): int
    {
        $limits = [];
        foreach ($sections as $section) {
            if ($section->type !== TopSectionType::Articles) {
                continue;
            }

            $limits[] = TopArticlesLimit::normalize($section->limit);
        }

        if ($limits === []) {
            return TopArticlesLimit::DEFAULT;
        }

        return max($limits);
    }

    /**
     * html セクションの bodyHtml（空は除く。translatable は全 locale 連結）
     *
     * @param  string|null $json 保存された JSON
     * @return list<string>
     */
    public function htmlBodies(?string $json): array
    {
        return $this->htmlBodiesAllLocales($json);
    }

    /**
     * html セクションの bodyHtml を全 locale 走査用に連結する
     *
     * @param  string|null $json 保存された JSON
     * @return list<string>
     */
    public function htmlBodiesAllLocales(?string $json): array
    {
        $bodies = [];
        foreach ($this->htmlBodyFragmentsAllLocales($json) as $fragment) {
            $bodies[] = $fragment['html'];
        }

        return $bodies;
    }

    /**
     * html セクションの bodyHtml をセクション・locale 単位で返す
     *
     * @param  string|null $json 保存された JSON
     * @return list<array{sectionId: string, locale: string, html: string}>
     */
    public function htmlBodyFragmentsAllLocales(?string $json): array
    {
        $fragments = [];
        foreach ($this->wireParser->decodeRawItems($json ?? '[]') as $item) {
            foreach ($this->fragmentsFromHtmlItem($item) as $fragment) {
                $fragments[] = $fragment;
            }
        }

        return $fragments;
    }

    /**
     * html セクション 1 件から locale ごとの断片を返す
     *
     * @param  mixed $item セクション行
     * @return list<array{sectionId: string, locale: string, html: string}>
     */
    private function fragmentsFromHtmlItem(mixed $item): array
    {
        $sectionId = $this->htmlSectionId($item);
        if ($sectionId === null) {
            return [];
        }

        $map = $this->translatableCodec->decodeWire(
            is_array($item) ? ($item['bodyHtml'] ?? '') : '',
        );
        if ($map === null) {
            return [];
        }

        return $this->fragmentsFromLocaleMap($sectionId, $map);
    }

    /**
     * html セクションの ID。対象外なら null
     *
     * @param mixed $item セクション行
     */
    private function htmlSectionId(mixed $item): ?string
    {
        if (! is_array($item) || ($item['type'] ?? null) !== TopSectionType::Html->value) {
            return null;
        }

        $sectionId = $item['id'] ?? null;

        return is_string($sectionId) && $sectionId !== '' ? $sectionId : null;
    }

    /**
     * @param  string                $sectionId セクション ID
     * @param  array<string, string> $map       Locale → HTML
     * @return list<array{sectionId: string, locale: string, html: string}>
     */
    private function fragmentsFromLocaleMap(string $sectionId, array $map): array
    {
        $fragments = [];
        foreach ($map as $locale => $html) {
            if ($locale === '' || $html === '') {
                continue;
            }

            $fragments[] = [
                'sectionId' => $sectionId,
                'locale' => $locale,
                'html' => $html,
            ];
        }

        return $fragments;
    }

    /**
     * デモ用の HTML + 記事一覧 JSON（bodyHtml は ja+en）
     *
     * @param  array{ja: string, en: string} $heading HTML 見出し
     * @param  array{ja: string, en: string} $lead    HTML リード
     *
     * @throws JsonException JSON encode failed.
     */
    public function demoHtmlAndArticlesJson(array $heading, array $lead): string
    {
        $bodyHtml = [
            'ja' => '<h1>'.$this->escapeHtml($heading['ja']).'</h1><p>'.$this->escapeHtml($lead['ja']).'</p>',
            'en' => '<h1>'.$this->escapeHtml($heading['en']).'</h1><p>'.$this->escapeHtml($lead['en']).'</p>',
        ];

        return json_encode([
            [
                'id' => 'demo-html',
                'type' => TopSectionType::Html->value,
                'bodyHtml' => $bodyHtml,
            ],
            [
                'id' => 'demo-articles',
                'type' => TopSectionType::Articles->value,
                'limit' => TopArticlesLimit::DEFAULT,
            ],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * HTML テキストをエスケープする
     *
     * @param string $value 本文
     */
    private function escapeHtml(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
