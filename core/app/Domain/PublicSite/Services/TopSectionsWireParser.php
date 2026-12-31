<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\PublicSite\Dto\TopSection;
use App\Domain\PublicSite\Enums\TopSectionType;
use App\Domain\PublicSite\ValueObjects\TopArticlesLimit;
use JsonException;

/**
 * TOP セクション JSON の Wire 復号・行検証
 */
final readonly class TopSectionsWireParser
{
    /**
     * @param TopSettingsTranslatableCodec $translatableCodec TOP translatable encode/decode
     */
    public function __construct(
        private TopSettingsTranslatableCodec $translatableCodec,
    ) {}

    /**
     * JSON 文字列をセクション列へ復号する
     *
     * @param  string      $json          保存された JSON
     * @param  string|null $visitorLocale 訪問者 locale
     * @return array{sections: list<TopSection>, errors: list<string>}
     */
    public function decode(string $json, ?string $visitorLocale = null): array
    {
        try {
            $raw = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return ['sections' => [], 'errors' => [__('admin.settings_validation.top_sections_invalid_json')]];
        }

        if (! is_array($raw) || ! array_is_list($raw)) {
            return ['sections' => [], 'errors' => [__('admin.settings_validation.top_sections_not_list')]];
        }

        return $this->parseList($raw, $visitorLocale);
    }

    /**
     * JSON 配列をそのまま返す（検証なし）
     *
     * @param  string $json 保存された JSON
     * @return list<mixed>
     */
    public function decodeRawItems(string $json): array
    {
        try {
            $raw = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return [];
        }

        if (! is_array($raw) || ! array_is_list($raw)) {
            return [];
        }

        return $raw;
    }

    /**
     * JSON 配列をセクション列へ変換する
     *
     * @param  list<mixed> $items         JSON 配列
     * @param  string|null $visitorLocale 訪問者 locale
     * @return array{sections: list<TopSection>, errors: list<string>}
     */
    private function parseList(array $items, ?string $visitorLocale = null): array
    {
        $errors = [];
        $sections = [];
        $ids = [];

        foreach ($items as $index => $item) {
            $parsed = $this->parseItem($item, $index, $visitorLocale);
            if (is_string($parsed)) {
                $errors[] = $parsed;

                continue;
            }

            if (in_array($parsed->id, $ids, true)) {
                $errors[] = __('admin.settings_validation.top_sections_duplicate_id', [
                    'index' => (string) $index,
                ]);

                continue;
            }

            $ids[] = $parsed->id;
            $sections[] = $parsed;
        }

        return ['sections' => $sections, 'errors' => $errors];
    }

    /**
     * JSON 1 件をセクションへ変換する
     *
     * @param mixed       $item          配列要素
     * @param integer     $index         配列インデックス
     * @param string|null $visitorLocale 訪問者 locale
     */
    private function parseItem(
        mixed $item,
        int $index,
        ?string $visitorLocale = null,
    ): TopSection|string {
        if (! is_array($item) || array_is_list($item)) {
            return __('admin.settings_validation.top_sections_item_not_object', [
                'index' => (string) $index,
            ]);
        }

        /** @var array<string, mixed> $item */
        $type = $this->resolveType($item, $index);
        if (is_string($type)) {
            return $type;
        }

        $keyError = $this->validateKeys($item, $type, $index);
        if ($keyError !== null) {
            return $keyError;
        }

        $id = $item['id'] ?? null;
        if (! is_string($id) || trim($id) === '') {
            return __('admin.settings_validation.top_sections_id_invalid', [
                'index' => (string) $index,
            ]);
        }

        $fieldError = $this->validateFields($item, $type, $index);
        if ($fieldError !== null) {
            return $fieldError;
        }

        return $this->makeSection($id, $type, $item, $visitorLocale);
    }

    /**
     * 種別を解決する
     *
     * @param  array<string, mixed> $item  配列要素
     * @param  integer              $index 配列インデックス
     */
    private function resolveType(array $item, int $index): TopSectionType|string
    {
        $raw = $item['type'] ?? null;
        $unknown = (string) __('admin.settings_validation.top_sections_unknown_type', [
            'index' => (string) $index,
        ]);
        if (! is_string($raw)) {
            return $unknown;
        }

        return TopSectionType::tryFrom($raw) ?? $unknown;
    }

    /**
     * 必須キーと余剰キーを検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param TopSectionType       $type  セクション種別
     * @param integer              $index 配列インデックス
     */
    private function validateKeys(array $item, TopSectionType $type, int $index): ?string
    {
        $required = $type->requiredWireKeys();
        $allowed = array_values(array_unique([...$required, ...$type->optionalWireKeys()]));
        $actual = array_keys($item);
        $unknown = array_values(array_diff($actual, $allowed));
        if ($unknown !== []) {
            return __('admin.settings_validation.top_sections_unknown_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $unknown),
            ]);
        }

        $missing = array_values(array_diff($required, $actual));
        if ($missing !== []) {
            return __('admin.settings_validation.top_sections_missing_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $missing),
            ]);
        }

        return null;
    }

    /**
     * 種別ごとのフィールド値を検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param TopSectionType       $type  セクション種別
     * @param integer              $index 配列インデックス
     */
    private function validateFields(array $item, TopSectionType $type, int $index): ?string
    {
        return match ($type) {
            TopSectionType::Articles => $this->validateArticlesFields($item, $index),
            TopSectionType::Html => $this->validateHtmlFields($item, $index),
        };
    }

    /**
     * articles セクションの limit を検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param integer              $index 配列インデックス
     */
    private function validateArticlesFields(array $item, int $index): ?string
    {
        if (! array_key_exists('limit', $item)) {
            return null;
        }

        if (TopArticlesLimit::tryFromWire($item['limit']) === null) {
            return __('admin.settings_validation.top_sections_limit_invalid', [
                'index' => (string) $index,
            ]);
        }

        return null;
    }

    /**
     * html セクションの bodyHtml を検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param integer              $index 配列インデックス
     */
    private function validateHtmlFields(array $item, int $index): ?string
    {
        $bodyHtml = $item['bodyHtml'] ?? null;
        if (! $this->translatableCodec->isValidBodyHtmlWire($bodyHtml)) {
            return __('admin.settings_validation.top_sections_field_not_string', [
                'index' => (string) $index,
                'key' => 'bodyHtml',
            ]);
        }

        $localeErrors = $this->translatableCodec->validateBodyHtmlWireLocales($bodyHtml);
        if ($localeErrors !== []) {
            return $localeErrors[0];
        }

        return null;
    }

    /**
     * 検証済み配列からセクション DTO を組み立てる
     *
     * @param string               $id            セクション ID
     * @param TopSectionType       $type          セクション種別
     * @param array<string, mixed> $item          配列要素
     * @param string|null          $visitorLocale 訪問者 locale
     */
    private function makeSection(
        string $id,
        TopSectionType $type,
        array $item,
        ?string $visitorLocale = null,
    ): TopSection {
        $bodyHtml = '';
        if ($type === TopSectionType::Html) {
            $wire = $item['bodyHtml'] ?? '';
            $bodyHtml = $visitorLocale !== null
                ? $this->translatableCodec->resolveBodyHtmlWire($wire, $visitorLocale)
                : $this->translatableCodec->resolveBodyHtmlWirePrimary($wire);
        }

        $limit = null;
        if ($type === TopSectionType::Articles && array_key_exists('limit', $item)) {
            $limit = TopArticlesLimit::tryFromWire($item['limit']);
        }

        return new TopSection(
            id: $id,
            type: $type,
            bodyHtml: $bodyHtml,
            limit: $limit,
        );
    }
}
