<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

/**
 * 管理画面に表示する製品名
 * - ログイン画面のサブタイトルと管理画面のメニュー上部に使う
 * - 管理 i18n 辞書の {brand} を置き換える
 */
final readonly class AdminBrandNameService
{
    /** 未設定時の製品名 */
    public const string DEFAULT_NAME = 'Shocotte CMS';

    /**
     * 表示する製品名。未設定・空白だけのときは既定名
     */
    public function name(): string
    {
        $raw = config('shocotte.admin_brand_name');
        $name = is_string($raw) ? trim($raw) : '';

        return $name === '' ? self::DEFAULT_NAME : $name;
    }

    /**
     * 辞書の文字列にある {brand} を製品名へ置き換える
     *
     * @param  array<array-key, mixed> $translations 管理 i18n 辞書
     * @return array<array-key, mixed>
     */
    public function apply(array $translations): array
    {
        $name = $this->name();
        array_walk_recursive($translations, static function (mixed &$value) use ($name): void {
            if (is_string($value)) {
                $value = str_replace('{brand}', $name, $value);
            }
        });

        return $translations;
    }
}
