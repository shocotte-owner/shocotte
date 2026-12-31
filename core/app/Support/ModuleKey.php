<?php

declare(strict_types=1);

namespace App\Support;

use InvalidArgumentException;

/**
 * オプションモジュールキーの形式検証
 */
final class ModuleKey
{
    private const string PATTERN = '[a-z][a-z0-9-]*';

    /**
     * キーが規約どおりか
     *
     * @param string $key モジュールキー
     */
    public static function isValid(string $key): bool
    {
        return preg_match('/\A'.self::PATTERN.'\z/', $key) === 1;
    }

    /**
     * キーを検証し、不正なら例外
     *
     * @param string $key モジュールキー
     *
     * @throws InvalidArgumentException キーが不正な場合
     */
    public static function assertValid(string $key): void
    {
        if (! self::isValid($key)) {
            throw new InvalidArgumentException('Invalid module key.');
        }
    }

    /**
     * キーから app/Modules 配下のディレクトリ名（Studly）を返す
     *
     * @param string $key モジュールキー
     */
    public static function directoryName(string $key): string
    {
        self::assertValid($key);

        return str($key)->studly()->toString();
    }

    /**
     * キーから規約どおりの ServiceProvider FQCN を返す
     *
     * @param string $key モジュールキー
     */
    public static function serviceProviderClass(string $key): string
    {
        $directory = self::directoryName($key);

        return "App\\Modules\\{$directory}\\{$directory}ServiceProvider";
    }
}
