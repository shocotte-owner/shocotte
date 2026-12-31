<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Support\AdminLocale;

/**
 * 管理設定保存の locale 許可リスト（Wire 許可 ∪ 既存保存）
 */
final readonly class TranslatableWireLocaleAllowList
{
    /**
     * @param TranslatableContentService $translatableContent Wire 許可の元
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * Wire 許可に既存保存マップの locale を加える
     *
     * @param  array<string, string>|null $existingMap 既存保存の locale マップ
     * @return list<string>
     */
    public function includingExistingMap(?array $existingMap): array
    {
        $extra = [];
        if ($existingMap !== null) {
            foreach (array_keys($existingMap) as $locale) {
                if (is_string($locale)) {
                    $extra[] = $locale;
                }
            }
        }

        return $this->union($extra);
    }

    /**
     * Wire 許可に追加 locale コードを和集合で加える
     *
     * @param  list<string> $extraLocales 既存 JSON 等から集めた locale
     * @return list<string>
     */
    public function union(array $extraLocales): array
    {
        $allowed = $this->translatableContent->allowedWireLocales();
        foreach ($extraLocales as $locale) {
            $code = trim($locale);
            if ($code === '' || ! AdminLocale::isValidLocaleTag($code)) {
                continue;
            }

            if (! in_array($code, $allowed, true)) {
                $allowed[] = $code;
            }
        }

        return $allowed;
    }
}
