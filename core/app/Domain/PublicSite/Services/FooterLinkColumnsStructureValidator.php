<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use JsonException;

/**
 * 公開フッター link columns（site_footer_link_columns）JSON の構造・Wire 検証
 */
final readonly class FooterLinkColumnsStructureValidator
{
    private const int TITLE_MAX = 255;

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
            return [__('admin.settings_validation.footer_link_columns_invalid_json')];
        }

        if (! is_array($decoded) || ! array_is_list($decoded)) {
            return [__('admin.settings_validation.footer_link_columns_not_list')];
        }

        $errors = [];
        $allowed = $allowedLocales ?? $this->translatableContent->allowedWireLocales();
        foreach ($decoded as $index => $column) {
            foreach ($this->validateColumn($column, (int) $index, $allowed) as $message) {
                $errors[] = $message;
            }
        }

        return $errors;
    }

    /**
     * リンク列 1 件を検証する
     *
     * @param mixed        $column  配列要素
     * @param integer      $index   配列インデックス
     * @param list<string> $allowed 許可 locale
     * @return list<string>
     */
    private function validateColumn(mixed $column, int $index, array $allowed): array
    {
        if (! is_array($column) || array_is_list($column)) {
            return [__('admin.settings_validation.footer_link_columns_column_not_object', [
                'index' => (string) $index,
            ])];
        }

        /** @var array<string, mixed> $column */
        $unknown = array_values(array_diff(array_keys($column), ['title', 'links']));
        if ($unknown !== []) {
            return [__('admin.settings_validation.footer_link_columns_unknown_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $unknown),
            ])];
        }

        foreach (['title', 'links'] as $required) {
            if (! array_key_exists($required, $column)) {
                return [__('admin.settings_validation.footer_link_columns_missing_keys', [
                    'index' => (string) $index,
                    'keys' => $required,
                ])];
            }
        }

        $titleErrors = $this->validateTitleWire($column['title'] ?? null, $index, $allowed);
        if ($titleErrors !== []) {
            return $titleErrors;
        }

        $links = $column['links'] ?? null;
        if (! is_array($links) || ! array_is_list($links)) {
            return [__('admin.settings_validation.footer_link_columns_links_not_list', [
                'index' => (string) $index,
            ])];
        }

        return $this->validateLinks($links, $index, $allowed);
    }

    /**
     * links 配列を検証する
     *
     * @param list<mixed>  $links   子 link 列
     * @param integer      $index   親列インデックス
     * @param list<string> $allowed 許可 locale
     * @return list<string>
     */
    private function validateLinks(array $links, int $index, array $allowed): array
    {
        foreach ($links as $linkIndex => $link) {
            if (! is_array($link) || array_is_list($link)) {
                return [__('admin.settings_validation.footer_link_columns_link_not_object', [
                    'index' => (string) $index,
                    'link' => (string) $linkIndex,
                ])];
            }

            /** @var array<string, mixed> $link */
            $linkErrors = $this->validateLink($link, $index, (int) $linkIndex, $allowed);
            if ($linkErrors !== []) {
                return $linkErrors;
            }
        }

        return [];
    }

    /**
     * link 1 件を検証する
     *
     * @param array<string, mixed> $link      Link 要素
     * @param integer              $index     親列インデックス
     * @param integer              $linkIndex Link インデックス
     * @param list<string>         $allowed   許可 locale
     * @return list<string>
     */
    private function validateLink(
        array $link,
        int $index,
        int $linkIndex,
        array $allowed,
    ): array {
        $unknown = array_values(array_diff(array_keys($link), ['label', 'href']));
        if ($unknown !== []) {
            return [__('admin.settings_validation.footer_link_columns_unknown_keys', [
                'index' => (string) $index,
                'keys' => implode(', ', $unknown),
            ])];
        }

        foreach (['label', 'href'] as $required) {
            if (! array_key_exists($required, $link)) {
                return [__('admin.settings_validation.footer_link_columns_missing_keys', [
                    'index' => (string) $index,
                    'keys' => $required,
                ])];
            }
        }

        if (! is_string($link['href'])) {
            return [__('admin.settings_validation.footer_link_columns_href_not_string', [
                'index' => (string) $index,
                'link' => (string) $linkIndex,
            ])];
        }

        return $this->validateLabelWire($link['label'] ?? null, $index, $linkIndex, $allowed);
    }

    /**
     * title Wire を検証する
     *
     * @param mixed        $wire    Title Wire
     * @param integer      $index   列インデックス
     * @param list<string> $allowed 許可 locale
     * @return list<string>
     */
    private function validateTitleWire(mixed $wire, int $index, array $allowed): array
    {
        if (is_string($wire)) {
            if (mb_strlen($wire) > self::TITLE_MAX) {
                return [__('admin.settings_validation.field_too_long', [
                    'max' => self::TITLE_MAX,
                ])];
            }

            return [];
        }

        if (! is_array($wire) || array_is_list($wire)) {
            return [__('admin.settings_validation.footer_link_columns_title_invalid', [
                'index' => (string) $index,
            ])];
        }

        return $this->codec->validateLocaleMapLengths(
            $this->codec->decodeWire($wire),
            self::TITLE_MAX,
            $allowed,
        );
    }

    /**
     * label Wire を検証する
     *
     * @param mixed        $wire      Label Wire
     * @param integer      $index     列インデックス
     * @param integer      $linkIndex Link インデックス
     * @param list<string> $allowed   許可 locale
     * @return list<string>
     */
    private function validateLabelWire(
        mixed $wire,
        int $index,
        int $linkIndex,
        array $allowed,
    ): array {
        if (is_string($wire)) {
            if (mb_strlen($wire) > self::LABEL_MAX) {
                return [__('admin.settings_validation.field_too_long', [
                    'max' => self::LABEL_MAX,
                ])];
            }

            return [];
        }

        if (! is_array($wire) || array_is_list($wire)) {
            return [__('admin.settings_validation.footer_link_columns_label_invalid', [
                'index' => (string) $index,
                'link' => (string) $linkIndex,
            ])];
        }

        return $this->codec->validateLocaleMapLengths(
            $this->codec->decodeWire($wire),
            self::LABEL_MAX,
            $allowed,
        );
    }
}
