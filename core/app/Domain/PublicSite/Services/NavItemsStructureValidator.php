<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use JsonException;

/**
 * 公開ナビ（nav_items）JSON の構造・label Wire 検証
 */
final readonly class NavItemsStructureValidator
{
    private const int LABEL_MAX = 255;

    /**
     * @param TopSettingsTranslatableCodec $codec               Translatable encode/decode
     * @param TranslatableContentService   $translatableContent 許可 locale
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * JSON 文字列を検証する
     *
     * @param  string            $json           保存候補 JSON
     * @param  list<string>|null $allowedLocales 許可 locale（省略時は Wire 既定）
     * @return list<string>
     */
    public function validateJson(string $json, ?array $allowedLocales = null): array
    {
        try {
            $decoded = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return [__('admin.settings_validation.nav_items_invalid_json')];
        }

        if (! is_array($decoded) || ! array_is_list($decoded)) {
            return [__('admin.settings_validation.nav_items_not_list')];
        }

        $errors = [];
        $allowed = $allowedLocales ?? $this->translatableContent->allowedWireLocales();
        foreach ($decoded as $index => $item) {
            foreach ($this->validateItem($item, (int) $index, $allowed) as $message) {
                $errors[] = $message;
            }
        }

        return $errors;
    }

    /**
     * ナビ 1 件を検証する
     *
     * @param mixed        $item    配列要素
     * @param integer      $index   配列インデックス
     * @param list<string> $allowed 許可 locale
     * @return list<string>
     */
    private function validateItem(mixed $item, int $index, array $allowed): array
    {
        if (! is_array($item) || array_is_list($item)) {
            return [__('admin.settings_validation.nav_items_item_not_object', [
                'index' => (string) $index,
            ])];
        }

        /** @var array<string, mixed> $item */
        $type = $item['type'] ?? 'link';
        if (! in_array($type, ['link', 'dropdown'], true)) {
            return [__('admin.settings_validation.nav_items_unknown_type', [
                'index' => (string) $index,
            ])];
        }

        return match ($type) {
            'link' => $this->validateLinkItem($item, $index, $allowed),
            'dropdown' => $this->validateDropdownItem($item, $index, $allowed),
        };
    }

    /**
     * link 行を検証する
     *
     * @param array<string, mixed> $item    配列要素
     * @param integer              $index   配列インデックス
     * @param list<string>         $allowed 許可 locale
     * @return list<string>
     */
    private function validateLinkItem(array $item, int $index, array $allowed): array
    {
        $shapeError = $this->validateLinkShape($item, $index);
        if ($shapeError !== null) {
            return [$shapeError];
        }

        return $this->validateLabelWire($item['label'] ?? null, $index, $allowed);
    }

    /**
     * link のキー・href 形を検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param integer              $index 配列インデックス
     */
    private function validateLinkShape(array $item, int $index): ?string
    {
        $unknown = array_values(array_diff(array_keys($item), ['type', 'label', 'href']));
        if ($unknown !== []) {
            return __('admin.settings_validation.nav_items_unknown_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $unknown),
            ]);
        }

        foreach (['label', 'href'] as $required) {
            if (! array_key_exists($required, $item)) {
                return __('admin.settings_validation.nav_items_missing_keys', [
                    'index' => (string) $index,
                    'keys' => $required,
                ]);
            }
        }

        if (! is_string($item['href'])) {
            return __('admin.settings_validation.nav_items_href_not_string', [
                'index' => (string) $index,
            ]);
        }

        return null;
    }

    /**
     * dropdown 行を検証する
     *
     * @param array<string, mixed> $item    配列要素
     * @param integer              $index   配列インデックス
     * @param list<string>         $allowed 許可 locale
     * @return list<string>
     */
    private function validateDropdownItem(array $item, int $index, array $allowed): array
    {
        $shapeError = $this->validateDropdownShape($item, $index);
        if ($shapeError !== null) {
            return [$shapeError];
        }

        $errors = $this->validateLabelWire($item['label'] ?? null, $index, $allowed);
        if ($errors !== []) {
            return $errors;
        }

        /** @var list<mixed> $children */
        $children = $item['children'];

        return $this->validateChildren($children, $index, $allowed);
    }

    /**
     * dropdown のキー・children 形を検証する
     *
     * @param array<string, mixed> $item  配列要素
     * @param integer              $index 配列インデックス
     */
    private function validateDropdownShape(array $item, int $index): ?string
    {
        $unknown = array_values(array_diff(array_keys($item), ['type', 'label', 'children']));
        if ($unknown !== []) {
            return __('admin.settings_validation.nav_items_unknown_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $unknown),
            ]);
        }

        foreach (['label', 'children'] as $required) {
            if (! array_key_exists($required, $item)) {
                return __('admin.settings_validation.nav_items_missing_keys', [
                    'index' => (string) $index,
                    'keys' => $required,
                ]);
            }
        }

        $children = $item['children'] ?? null;
        if (! is_array($children) || ! array_is_list($children)) {
            return __('admin.settings_validation.nav_items_children_not_list', [
                'index' => (string) $index,
            ]);
        }

        return null;
    }

    /**
     * dropdown の子 link 列を検証する
     *
     * @param list<mixed>  $children 子要素
     * @param integer      $index    親インデックス
     * @param list<string> $allowed  許可 locale
     * @return list<string>
     */
    private function validateChildren(array $children, int $index, array $allowed): array
    {
        foreach ($children as $childIndex => $child) {
            if (! is_array($child) || array_is_list($child)) {
                return [__('admin.settings_validation.nav_items_child_not_object', [
                    'index' => (string) $index,
                    'child' => (string) $childIndex,
                ])];
            }

            /** @var array<string, mixed> $child */
            $childType = $child['type'] ?? 'link';
            if ($childType !== 'link') {
                return [__('admin.settings_validation.nav_items_child_not_link', [
                    'index' => (string) $index,
                    'child' => (string) $childIndex,
                ])];
            }

            $childErrors = $this->validateLinkItem($child, $index, $allowed);
            if ($childErrors !== []) {
                return $childErrors;
            }
        }

        return [];
    }

    /**
     * label Wire（string または locale マップ）を検証する
     *
     * @param mixed        $wire    Label Wire
     * @param integer      $index   配列インデックス
     * @param list<string> $allowed 許可 locale
     * @return list<string>
     */
    private function validateLabelWire(mixed $wire, int $index, array $allowed): array
    {
        if (is_string($wire)) {
            if (mb_strlen($wire) > self::LABEL_MAX) {
                return [__('admin.settings_validation.field_too_long', [
                    'max' => self::LABEL_MAX,
                ])];
            }

            return [];
        }

        if (! is_array($wire) || array_is_list($wire)) {
            return [__('admin.settings_validation.nav_items_label_invalid', [
                'index' => (string) $index,
            ])];
        }

        return $this->codec->validateLocaleMapLengths(
            $this->codec->decodeWire($wire),
            self::LABEL_MAX,
            $allowed,
        );
    }
}
