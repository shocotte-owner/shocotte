<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;

/**
 * form_parts の translatable Wire と DB 保存形の変換
 */
final readonly class FormPartsWireService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param TranslatableOptionsService $optionsTranslatable 選択肢 Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
        private TranslatableOptionsService $optionsTranslatable,
    ) {}

    /**
     * Wire 入力を DB 保存形へ正規化する
     *
     * @param  array<int, mixed> $wireParts Wire パーツ配列
     * @return list<array<string, mixed>>
     */
    public function normalizeWireForStorage(array $wireParts): array
    {
        $stored = [];
        foreach ($wireParts as $part) {
            if (! is_array($part)) {
                continue;
            }

            /** @var array<string, mixed> $part */
            $next = $part;
            $partType = $part['partType'] ?? null;
            if (is_string($partType) && trim($partType) !== '') {
                $next['partType'] = FormPartsNormalizer::canonicalPartTypeValue(trim($partType));
            }

            if (array_key_exists('label', $part)) {
                $normalizedLabel = $this->translatableContent->normalizeForStorage($part['label']);
                $next['label'] = $normalizedLabel ?? [];
            }

            if (array_key_exists('options', $part)) {
                $next['options'] = $this->optionsTranslatable->normalizeForStorage(
                    $part['options'],
                );
            }

            $stored[] = $next;
        }

        return $stored;
    }

    /**
     * DB 保存形を管理 API Wire へ整形する
     *
     * @param  array<int, mixed>|null $stored 保存済みパーツ
     * @return list<array<string, mixed>>|null
     */
    public function formatStoredForAdminWire(?array $stored): ?array
    {
        if ($stored === null) {
            return null;
        }

        $wire = [];
        foreach ($stored as $part) {
            if (! is_array($part)) {
                continue;
            }

            /** @var array<string, mixed> $part */
            $next = $part;
            if (array_key_exists('label', $part)) {
                $next['label'] = $this->formatLabelForAdminWire($part['label']);
            }

            if (array_key_exists('options', $part)) {
                $next['options'] = $this->optionsTranslatable->formatForAdminWire(
                    $part['options'],
                );
            }

            $wire[] = $next;
        }

        return $wire;
    }

    /**
     * 公開多言語 OFF のとき、同じ fieldKey の label と選択肢で既存の他言語を残す
     *
     * ON のときは incoming をそのまま返す。入力に無い部品は残さない
     *
     * @param list<array<string, mixed>> $incoming 正規化済み form_parts
     * @param array<int, mixed>|null     $existing 保存済み form_parts
     * @return list<array<string, mixed>>
     *
     * @SuppressWarnings("PHPMD.CyclomaticComplexity")
     */
    public function preserveExistingLocalesWhenDisabled(array $incoming, ?array $existing): array
    {
        if ($this->translatableContent->isMultilingualEnabled() || $existing === null) {
            return $incoming;
        }

        $existingByKey = [];
        foreach ($existing as $part) {
            if (! is_array($part)) {
                continue;
            }

            $key = $part['fieldKey'] ?? null;
            if (is_string($key) && $key !== '') {
                $existingByKey[$key] = $part;
            }
        }

        $merged = [];
        foreach ($incoming as $part) {
            $key = $part['fieldKey'] ?? null;
            if (! is_string($key) || ! isset($existingByKey[$key])) {
                $merged[] = $part;

                continue;
            }

            $merged[] = $this->mergePartLocales($part, $existingByKey[$key]);
        }

        return $merged;
    }

    /**
     * 1 部品の label と選択肢を、既存の他言語を残して更新する
     *
     * @param array<string, mixed> $incoming 正規化済み部品
     * @param array<string, mixed> $existing 保存済み部品
     * @return array<string, mixed>
     */
    private function mergePartLocales(array $incoming, array $existing): array
    {
        if (array_key_exists('label', $incoming)) {
            $incomingLabel = $incoming['label'];
            $existingLabel = $existing['label'] ?? null;
            $incoming['label'] = $this->translatableContent->preserveExistingLocalesWhenDisabled(
                is_array($incomingLabel) ? $incomingLabel : null,
                is_array($existingLabel) ? $existingLabel : null,
            ) ?? [];
        }

        if (array_key_exists('options', $incoming)) {
            $incomingOptions = $incoming['options'];
            $existingOptions = $existing['options'] ?? null;
            if (! is_array($incomingOptions) && ! $this->translatableContent->isMultilingualEnabled()) {
                $incoming['options'] = $this->clearedPrimaryOptions($existingOptions);
            } else {
                $incoming['options'] = $this->optionsTranslatable->preserveExistingLocalesWhenDisabled(
                    is_array($incomingOptions) ? $incomingOptions : null,
                    is_array($existingOptions) ? $existingOptions : null,
                );
            }
        }

        return $incoming;
    }

    /**
     * 空の選択肢は主言語だけを空にし、保存済みの他言語の選択肢は残す
     *
     * @param  mixed $existing 保存済み options
     * @return array<string, list<string>>
     */
    private function clearedPrimaryOptions(mixed $existing): array
    {
        $merged = [];
        if (is_array($existing) && ! array_is_list($existing)) {
            foreach ($existing as $locale => $list) {
                if (! is_string($locale) || ! is_array($list)) {
                    continue;
                }

                /** @var list<string> $list */
                $merged[$locale] = array_values($list);
            }
        }

        $merged[$this->translatableContent->storagePrimaryLocale()] = [];

        return $merged;
    }

    /**
     * @param mixed $label 保存済み label
     */
    private function formatLabelForAdminWire(mixed $label): mixed
    {
        if (is_array($label)) {
            /** @var array<string, string> $label */
            return $this->translatableContent->formatForAdminWire($label);
        }

        return $label;
    }
}
