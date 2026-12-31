<?php

declare(strict_types=1);

namespace App\Support;

use InvalidArgumentException;

/**
 * テーマ取り込み用メタファイル（theme.import.meta.json）のパース
 */
final class ThemeImportManifest
{
    public const string FILE_NAME = 'theme.import.meta.json';

    /**
     * @param  string       $slug         テーマ識別子
     * @param  string       $name         表示名
     * @param  string|null  $description  短い主題説明
     * @param  boolean      $coversMember テーマ独自の会員ページ部品の有無
     * @param  boolean      $coversEc     テーマ独自の EC ページ部品の有無
     * @param  list<string> $media        取込材料メディア（parts 相対）
     */
    public function __construct(
        public readonly string $slug,
        public readonly string $name,
        public readonly ?string $description = null,
        public readonly bool $coversMember = false,
        public readonly bool $coversEc = false,
        public readonly array $media = [],
    ) {}

    /**
     * JSON 文字列からメタファイルをパースする
     *
     * @param  string $raw JSON 本文
     *
     * @throws InvalidArgumentException JSON 形状または必須項目が不正.
     */
    public static function parse(string $raw): self
    {
        return self::fromDecodedArray(self::decodeJsonObject($raw));
    }

    /**
     * デコード済み JSON オブジェクトからメタファイルを構築する
     *
     * @param  array<string, mixed> $decoded JSON オブジェクト
     *
     * @throws InvalidArgumentException JSON 形状または必須項目が不正.
     */
    public static function fromDecodedArray(array $decoded): self
    {
        $slug = $decoded['slug'] ?? null;
        $name = $decoded['name'] ?? null;
        $description = $decoded['description'] ?? null;

        if (! is_string($slug) || trim($slug) === '') {
            throw new InvalidArgumentException(
                __('admin.errors.theme_meta_slug_required', ['file' => self::FILE_NAME]),
            );
        }

        if (! is_string($name) || trim($name) === '') {
            throw new InvalidArgumentException(
                __('admin.errors.theme_meta_name_required', ['file' => self::FILE_NAME]),
            );
        }

        if ($description !== null && ! is_string($description)) {
            throw new InvalidArgumentException(
                __('admin.errors.theme_meta_description_string', ['file' => self::FILE_NAME]),
            );
        }

        $trimmedSlug = trim($slug);
        ThemeImportSlug::assertValid($trimmedSlug);

        $trimmedDescription = is_string($description) ? trim($description) : '';
        $media = ThemeImportMediaPath::normalizeList($decoded['media'] ?? null);

        return new self(
            slug: $trimmedSlug,
            name: trim($name),
            description: $trimmedDescription !== '' ? $trimmedDescription : null,
            coversMember: self::readOptionalBoolean($decoded, 'coversMember'),
            coversEc: self::readOptionalBoolean($decoded, 'coversEc'),
            media: $media,
        );
    }

    /**
     * 任意 boolean を読む（省略時は false）
     *
     * @param  array<string, mixed> $decoded JSON オブジェクト
     * @param  string               $key     フィールド名
     *
     * @throws InvalidArgumentException 型が boolean でない.
     */
    private static function readOptionalBoolean(array $decoded, string $key): bool
    {
        if (! array_key_exists($key, $decoded)) {
            return false;
        }

        $value = $decoded[$key];
        if (! is_bool($value)) {
            throw new InvalidArgumentException(
                self::FILE_NAME.sprintf(': "%s" must be a boolean', $key),
            );
        }

        return $value;
    }

    /**
     * JSON 文字列を連想配列へデコードする
     *
     * @param  string $raw JSON 本文
     * @return array<string, mixed>
     *
     * @throws InvalidArgumentException JSON 形状または必須項目が不正.
     */
    private static function decodeJsonObject(string $raw): array
    {
        try {
            $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new InvalidArgumentException(
                self::FILE_NAME.' is not valid JSON',
            );
        }

        if (! is_array($decoded)) {
            throw new InvalidArgumentException(
                self::FILE_NAME.' must be a JSON object',
            );
        }

        return $decoded;
    }
}
