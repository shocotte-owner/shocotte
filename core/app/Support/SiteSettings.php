<?php

declare(strict_types=1);

namespace App\Support;

use App\Domain\Setting\Services\SettingWriteService;

/**
 * config/shocotte.php の site_settings 定義参照ヘルパ
 *
 * 書き込み・ensure は {@see SettingWriteService}
 */
class SiteSettings
{
    /**
     * config/shocotte.php の site_settings 定義
     *
     * @return array<string, array{
     *     public_visible: bool,
     *     default: string|null,
     *     type: string,
     *     options: list<string>|null,
     *     help_key: string|null,
     * }>
     */
    public static function definitions(): array
    {
        /** @var array<string, array{public_visible?: bool, default?: string|null, type?: string, options?: list<string>, help_key?: string}> $definitions */
        $definitions = config('shocotte.site_settings', []);

        $normalized = [];
        foreach ($definitions as $key => $definition) {
            $normalized[$key] = [
                'public_visible' => (bool) ($definition['public_visible'] ?? false),
                'default' => array_key_exists('default', $definition)
                    ? ($definition['default'] === null ? null : (string) $definition['default'])
                    : null,
                'type' => (string) ($definition['type'] ?? 'text'),
                'options' => isset($definition['options']) && is_array($definition['options'])
                    ? array_values(array_map(static fn (mixed $v): string => (string) $v, $definition['options']))
                    : null,
                'help_key' => isset($definition['help_key']) && is_string($definition['help_key'])
                    ? $definition['help_key']
                    : null,
            ];
        }

        return $normalized;
    }

    /**
     * 登録済みキーか
     *
     * @param  string $key 設定キー
     */
    public static function isRegistered(string $key): bool
    {
        return array_key_exists($key, self::definitions());
    }
}
