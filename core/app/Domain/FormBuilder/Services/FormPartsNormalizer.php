<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\FormPartDefinition;
use App\Domain\FormBuilder\Enums\FormPartType;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;

/**
 * form_parts JSONをフォームパーツ定義に正規化する
 */
final class FormPartsNormalizer
{
    /**
     * DB/Wire配列をパーツ定義に変換する
     *
     * @param  array<int, array<string, mixed>>|null $raw            生のパーツ定義
     * @param  string|null                           $visitorLocale  訪問者 locale
     * @param  TranslatableContentService|null       $translatable   Translatable 解決
     * @param  TranslatableOptionsService|null       $optionsService 選択肢 Translatable 解決
     * @return list<FormPartDefinition>
     */
    public static function normalize(
        ?array $raw,
        ?string $visitorLocale = null,
        ?TranslatableContentService $translatable = null,
        ?TranslatableOptionsService $optionsService = null,
    ): array {
        if ($raw === null || $raw === []) {
            return [];
        }

        $parts = [];
        foreach ($raw as $item) {
            $part = self::parsePartItem($item, $visitorLocale, $translatable, $optionsService);
            if ($part !== null) {
                $parts[] = $part;
            }
        }

        return $parts;
    }

    /**
     * 公開API用parts配列へ変換する
     *
     * @param  array<int, array<string, mixed>>|null $raw            生のパーツ定義
     * @param  string|null                           $visitorLocale  訪問者 locale
     * @param  TranslatableContentService|null       $translatable   Translatable 解決
     * @param  TranslatableOptionsService|null       $optionsService 選択肢 Translatable 解決
     * @return list<array<string, mixed>>
     */
    public static function toPublicParts(
        ?array $raw,
        ?string $visitorLocale = null,
        ?TranslatableContentService $translatable = null,
        ?TranslatableOptionsService $optionsService = null,
    ): array {
        return array_map(
            static fn (FormPartDefinition $part): array => $part->toPublicArray(),
            self::normalize($raw, $visitorLocale, $translatable, $optionsService),
        );
    }

    /**
     * 検証済みページ属性の form_parts ラベルを翻訳する
     *
     * @param  array<string, mixed> $attributes ページ属性
     * @return array<string, mixed>
     */
    public static function resolveLabelsInAttributes(array $attributes): array
    {
        $parts = $attributes['form_parts'] ?? null;
        if (! is_array($parts)) {
            return $attributes;
        }

        $attributes['form_parts'] = self::resolveWirePartLabels($parts);

        return $attributes;
    }

    /**
     * 保存前などに ui.* 焼き付きラベルだけ翻訳する（パーツは落とさない）
     *
     * @param  array<int, mixed> $parts Wire パーツ配列
     * @return list<mixed>
     */
    public static function resolveWirePartLabels(array $parts): array
    {
        $resolved = [];
        foreach ($parts as $part) {
            if (! is_array($part)) {
                $resolved[] = $part;

                continue;
            }

            $label = $part['label'] ?? null;
            if (is_string($label)) {
                $part['label'] = FormPartLocaleResolver::resolveLabel($label, null, null);
            }
            $resolved[] = $part;
        }

        return $resolved;
    }

    /**
     * 1パーツを解析する
     *
     * @param mixed                           $item           生のパーツ
     * @param string|null                     $visitorLocale  訪問者 locale
     * @param TranslatableContentService|null $translatable   Translatable 解決
     * @param TranslatableOptionsService|null $optionsService 選択肢 Translatable 解決
     */
    private static function parsePartItem(
        mixed $item,
        ?string $visitorLocale,
        ?TranslatableContentService $translatable,
        ?TranslatableOptionsService $optionsService,
    ): ?FormPartDefinition {
        if (! is_array($item)) {
            return null;
        }

        $fieldKey = self::stringValue($item, 'fieldKey');
        $partTypeRaw = self::stringValue($item, 'partType');
        $label = FormPartLocaleResolver::resolveLabel(
            $item['label'] ?? null,
            $visitorLocale,
            $translatable,
        );

        if ($fieldKey === '' || $partTypeRaw === '' || $label === '') {
            return null;
        }

        $partType = self::resolvePartType($partTypeRaw);
        if ($partType === null) {
            return null;
        }

        $options = FormPartLocaleResolver::resolveOptions(
            $item['options'] ?? null,
            $visitorLocale,
            $optionsService,
        );
        $validationRegex = self::normalizeValidationRegex(
            self::stringValue($item, 'validationRegex'),
        );

        if (! self::isValidPartConfiguration($partType, $options, $validationRegex)) {
            return null;
        }

        $birthdate = $partType === FormPartType::Datepicker
            && filter_var($item['birthdate'] ?? false, FILTER_VALIDATE_BOOLEAN);

        return new FormPartDefinition(
            $fieldKey,
            $partType,
            $label,
            (bool) ($item['required'] ?? false),
            $options,
            $validationRegex,
            $birthdate,
        );
    }

    /**
     * 種別ごとの必須設定を確認する
     *
     * @param  FormPartType      $partType        パーツ種別
     * @param  list<string>|null $options         選択肢
     * @param  string|null       $validationRegex 正規表現
     */
    private static function isValidPartConfiguration(
        FormPartType $partType,
        ?array $options,
        ?string $validationRegex,
    ): bool {
        if ($partType === FormPartType::Radio) {
            return $options !== null && $options !== [];
        }

        if ($partType === FormPartType::InputRegex) {
            return $validationRegex !== null && $validationRegex !== '';
        }

        return true;
    }

    /**
     * 種別文字列を canonical Wire 値へ変換する
     *
     * @param  string $raw 種別文字列
     */
    public static function canonicalPartTypeValue(string $raw): string
    {
        $partType = self::resolvePartType($raw);

        if ($partType === null) {
            return $raw;
        }

        return $partType->value;
    }

    /**
     * 種別文字列をEnumへ変換する
     *
     * @param  string $raw 種別文字列
     */
    private static function resolvePartType(string $raw): ?FormPartType
    {
        return match ($raw) {
            'input_text', 'text' => FormPartType::InputText,
            'input_email', 'email' => FormPartType::InputEmail,
            'input_number' => FormPartType::InputNumber,
            'input_regex' => FormPartType::InputRegex,
            'datepicker' => FormPartType::Datepicker,
            'textarea' => FormPartType::Textarea,
            'radio', 'select' => FormPartType::Radio,
            'checkbox' => FormPartType::Checkbox,
            default => FormPartType::tryFrom($raw),
        };
    }

    /**
     * 正規表現を正規化する
     *
     * @param  string $raw 正規表現
     */
    private static function normalizeValidationRegex(string $raw): ?string
    {
        $trimmed = trim($raw);

        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * 文字列値を取得する
     *
     * @param  array<string, mixed> $item パーツ
     * @param  string               $key  CamelCaseキー
     */
    private static function stringValue(array $item, string $key): string
    {
        $value = $item[$key] ?? null;

        return is_string($value) ? trim($value) : '';
    }
}
