<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\PublicSiteFooterSettingKey;
use JsonException;

/**
 * 公開フッター link columns の translatable 検証と公開解決
 */
final readonly class FooterLinkColumnsTranslatableService
{
    /**
     * @param FooterLinkColumnsStructureValidator $structureValidator  構造・Wire 検証
     * @param TranslatableWireLocaleAllowList     $localeAllowList     既存 locale 込み許可
     * @param NestedSettingLocaleCollector        $localeCollector     JSON 内 locale 収集
     * @param TranslatableContentService          $translatableContent Locale 解決
     * @param TopSettingsTranslatableCodec        $codec               Translatable encode/decode
     */
    public function __construct(
        private FooterLinkColumnsStructureValidator $structureValidator,
        private TranslatableWireLocaleAllowList $localeAllowList,
        private NestedSettingLocaleCollector $localeCollector,
        private TranslatableContentService $translatableContent,
        private TopSettingsTranslatableCodec $codec,
    ) {}

    /**
     * 管理保存時の site_footer_link_columns 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $key = PublicSiteFooterSettingKey::LinkColumns->value;
        if (! array_key_exists($key, $settings)) {
            return [];
        }

        $allowed = $this->localeAllowList->union(
            $this->localeCollector->fromFooterLinkColumns($snapshot->get($key)),
        );
        $errors = $this->structureValidator->validateJson(
            (string) $settings[$key],
            $allowed,
        );
        if ($errors === []) {
            return [];
        }

        return [$key => $errors];
    }

    /**
     * 公開 API 向けに title / label を訪問者 locale の 1 値へ解決した JSON を返す
     *
     * @param string|null $json          保存済み JSON
     * @param string      $visitorLocale 訪問者 locale
     */
    public function resolveForPublic(?string $json, string $visitorLocale): string
    {
        $raw = $json ?? '[]';
        try {
            $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return $raw;
        }

        if (! is_array($decoded) || ! array_is_list($decoded)) {
            return $raw;
        }

        $resolved = [];
        foreach ($decoded as $column) {
            if (! is_array($column) || array_is_list($column)) {
                continue;
            }

            /** @var array<string, mixed> $column */
            $resolved[] = $this->projectColumnForPublic($column, $visitorLocale);
        }

        try {
            return json_encode($resolved, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        } catch (JsonException) {
            return $raw;
        }
    }

    /**
     * 1 列を公開向けに投影する
     *
     * @param  array<string, mixed> $column        列
     * @param  string               $visitorLocale 訪問者 locale
     * @return array{title: string, links: list<array{label: string, href: string}>}
     */
    private function projectColumnForPublic(array $column, string $visitorLocale): array
    {
        $links = [];
        $rawLinks = $column['links'] ?? null;
        if (is_array($rawLinks) && array_is_list($rawLinks)) {
            foreach ($rawLinks as $link) {
                if (! is_array($link) || array_is_list($link)) {
                    continue;
                }

                $href = is_string($link['href'] ?? null) ? (string) $link['href'] : '/';
                $links[] = [
                    'label' => $this->resolveLabelWire($link['label'] ?? '', $visitorLocale),
                    'href' => $href,
                ];
            }
        }

        return [
            'title' => $this->resolveLabelWire($column['title'] ?? '', $visitorLocale),
            'links' => $links,
        ];
    }

    /**
     * label / title Wire を訪問者 locale の 1 文字列へ解決する
     *
     * @param mixed  $wire          Wire
     * @param string $visitorLocale 訪問者 locale
     */
    private function resolveLabelWire(mixed $wire, string $visitorLocale): string
    {
        $map = is_array($wire)
            ? $this->codec->decodeWire($wire)
            : $this->codec->decodeStoredText(is_string($wire) ? $wire : null);

        return $this->translatableContent->resolveString($map, $visitorLocale) ?? '';
    }
}
