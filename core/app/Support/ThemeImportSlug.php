<?php

declare(strict_types=1);

namespace App\Support;

use InvalidArgumentException;

/**
 * テーマ import 用 slug 検証（TS の assertValidThemeImportSlug と整合）
 */
final class ThemeImportSlug
{
    private const string PATTERN = '/^[a-z][a-z0-9-]*$/';

    private const string RESERVED_SHARED = '_shared';

    /**
     * slug を検証し、不正なら例外を投げる
     *
     * @param  string $slug テーマ slug
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public static function assertValid(string $slug): void
    {
        $trimmed = trim($slug);
        if ($trimmed === '') {
            throw new InvalidArgumentException('Theme slug must not be empty');
        }

        if ($trimmed === self::RESERVED_SHARED) {
            throw new InvalidArgumentException(
                sprintf('Theme slug "%s" is reserved', $trimmed),
            );
        }

        if (preg_match(self::PATTERN, $trimmed) !== 1) {
            throw new InvalidArgumentException(
                sprintf(
                    'Theme slug "%s" is invalid (use lowercase letters, digits, and hyphens; must start with a letter)',
                    $trimmed,
                ),
            );
        }
    }
}
