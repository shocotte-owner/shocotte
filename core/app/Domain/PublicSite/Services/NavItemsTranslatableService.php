<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Setting\Dto\SettingSnapshot;
use JsonException;

/**
 * 公開ナビ（nav_items）の label translatable 検証と公開解決
 */
final readonly class NavItemsTranslatableService
{
    private const string SETTING_KEY = 'nav_items';

    /**
     * @param NavItemsStructureValidator      $structureValidator  構造・label 検証
     * @param TranslatableContentService      $translatableContent Locale 解決
     * @param TopSettingsTranslatableCodec    $codec               Translatable encode/decode
     * @param TranslatableWireLocaleAllowList $localeAllowList     既存 locale 込み許可
     * @param NestedSettingLocaleCollector    $localeCollector     JSON 内 locale 収集
     */
    public function __construct(
        private NavItemsStructureValidator $structureValidator,
        private TranslatableContentService $translatableContent,
        private TopSettingsTranslatableCodec $codec,
        private TranslatableWireLocaleAllowList $localeAllowList,
        private NestedSettingLocaleCollector $localeCollector,
    ) {}

    /**
     * 管理保存時の nav_items 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        if (! array_key_exists(self::SETTING_KEY, $settings)) {
            return [];
        }

        $allowed = $this->localeAllowList->union(
            $this->localeCollector->fromNavItems($snapshot->get(self::SETTING_KEY)),
        );
        $errors = $this->structureValidator->validateJson(
            (string) $settings[self::SETTING_KEY],
            $allowed,
        );
        if ($errors === []) {
            return [];
        }

        return [self::SETTING_KEY => $errors];
    }

    /**
     * 公開 API 向けに label を訪問者 locale の 1 値へ解決した JSON を返す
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
        foreach ($decoded as $item) {
            if (! is_array($item) || array_is_list($item)) {
                continue;
            }

            /** @var array<string, mixed> $item */
            $projected = $this->projectItemForPublic($item, $visitorLocale);
            if ($projected !== null) {
                $resolved[] = $projected;
            }
        }

        try {
            return json_encode($resolved, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        } catch (JsonException) {
            return $raw;
        }
    }

    /**
     * 公開用に 1 件を投影する
     *
     * @param  array<string, mixed> $item          保存要素
     * @param  string               $visitorLocale 訪問者 locale
     * @return array<string, mixed>|null
     */
    private function projectItemForPublic(array $item, string $visitorLocale): ?array
    {
        $type = $item['type'] ?? 'link';
        if (! is_string($type)) {
            return null;
        }

        return match ($type) {
            'link' => $this->projectLinkForPublic($item, $visitorLocale),
            'dropdown' => $this->projectDropdownForPublic($item, $visitorLocale),
            default => null,
        };
    }

    /**
     * 公開用 link を投影する
     *
     * @param  array<string, mixed> $item          保存要素
     * @param  string               $visitorLocale 訪問者 locale
     * @return array{type: string, label: string, href: string}|null
     */
    private function projectLinkForPublic(array $item, string $visitorLocale): ?array
    {
        $href = $item['href'] ?? null;
        if (! is_string($href)) {
            return null;
        }

        return [
            'type' => 'link',
            'label' => $this->resolveLabelWire($item['label'] ?? '', $visitorLocale),
            'href' => $href,
        ];
    }

    /**
     * 公開用 dropdown を投影する
     *
     * @param  array<string, mixed> $item          保存要素
     * @param  string               $visitorLocale 訪問者 locale
     * @return array{type: string, label: string, children: list<array{type: string, label: string, href: string}>}|null
     */
    private function projectDropdownForPublic(array $item, string $visitorLocale): ?array
    {
        $childrenRaw = $item['children'] ?? null;
        if (! is_array($childrenRaw) || ! array_is_list($childrenRaw)) {
            return null;
        }

        $children = [];
        foreach ($childrenRaw as $child) {
            if (! is_array($child) || array_is_list($child)) {
                continue;
            }

            /** @var array<string, mixed> $child */
            $projected = $this->projectLinkForPublic($child, $visitorLocale);
            if ($projected !== null) {
                $children[] = $projected;
            }
        }

        return [
            'type' => 'dropdown',
            'label' => $this->resolveLabelWire($item['label'] ?? '', $visitorLocale),
            'children' => $children,
        ];
    }

    /**
     * label Wire を訪問者 locale の 1 値へ解決する
     *
     * @param mixed  $wire          Label Wire
     * @param string $visitorLocale 訪問者 locale
     */
    private function resolveLabelWire(mixed $wire, string $visitorLocale): string
    {
        $resolved = $this->translatableContent->resolveString(
            $this->codec->decodeWire($wire),
            $visitorLocale,
        );

        return $resolved ?? '';
    }
}
