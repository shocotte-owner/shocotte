<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use JsonException;

/**
 * ネストした設定 JSON から保存済み locale キーを集める
 */
final readonly class NestedSettingLocaleCollector
{
    /**
     * @param TopSettingsTranslatableCodec $codec Translatable decode
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
    ) {}

    /**
     * Wire 値から locale キーを返す
     *
     * @param  mixed $wire Wire
     * @return list<string>
     */
    public function fromWire(mixed $wire): array
    {
        $map = is_array($wire)
            ? $this->codec->decodeWire($wire)
            : $this->codec->decodeStoredText(is_string($wire) ? $wire : null);

        return $map === null ? [] : array_keys($map);
    }

    /**
     * オブジェクト配列 JSON を走査して locale を集める
     *
     * @param  string|null                                  $json    保存済み JSON
     * @param  callable(array<string, mixed>): list<string> $extract 各要素から locale を取る
     * @return list<string>
     */
    public function fromObjectList(?string $json, callable $extract): array
    {
        $decoded = $this->decodeObjectList($json);
        if ($decoded === null) {
            return [];
        }

        $locales = [];
        foreach ($decoded as $rawItem) {
            if (! is_array($rawItem) || array_is_list($rawItem)) {
                continue;
            }

            /** @var array<string, mixed> $item */
            $item = $rawItem;
            foreach ($extract($item) as $locale) {
                $locales[] = $locale;
            }
        }

        return array_values(array_unique($locales));
    }

    /**
     * footer link columns 用
     *
     * @param  string|null $json 保存済み JSON
     * @return list<string>
     */
    public function fromFooterLinkColumns(?string $json): array
    {
        return $this->fromObjectList($json, function (array $column): array {
            $locales = $this->fromWire($column['title'] ?? null);
            $links = $column['links'] ?? null;
            if (! is_array($links) || ! array_is_list($links)) {
                return $locales;
            }

            return [...$locales, ...$this->fromLinkLabels($links)];
        });
    }

    /**
     * nav_items 用
     *
     * @param  string|null $json 保存済み JSON
     * @return list<string>
     */
    public function fromNavItems(?string $json): array
    {
        return $this->fromObjectList($json, function (array $item): array {
            $locales = $this->fromWire($item['label'] ?? null);
            $children = $item['children'] ?? null;
            if (! is_array($children) || ! array_is_list($children)) {
                return $locales;
            }

            return [...$locales, ...$this->fromChildLabels($children)];
        });
    }

    /**
     * @param  list<mixed> $links リンク配列
     * @return list<string>
     */
    private function fromLinkLabels(array $links): array
    {
        $locales = [];
        foreach ($links as $link) {
            if (! is_array($link) || array_is_list($link)) {
                continue;
            }

            foreach ($this->fromWire($link['label'] ?? null) as $locale) {
                $locales[] = $locale;
            }
        }

        return $locales;
    }

    /**
     * @param  list<mixed> $children 子リンク配列
     * @return list<string>
     */
    private function fromChildLabels(array $children): array
    {
        $locales = [];
        foreach ($children as $child) {
            if (! is_array($child) || array_is_list($child)) {
                continue;
            }

            foreach ($this->fromWire($child['label'] ?? null) as $locale) {
                $locales[] = $locale;
            }
        }

        return $locales;
    }

    /**
     * @param  string|null $json JSON
     * @return list<mixed>|null
     */
    private function decodeObjectList(?string $json): ?array
    {
        if ($json === null || trim($json) === '') {
            return null;
        }

        try {
            $decoded = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }

        if (! is_array($decoded) || ! array_is_list($decoded)) {
            return null;
        }

        return $decoded;
    }
}
