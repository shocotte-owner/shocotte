<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableWireLocaleAllowList;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\TopSectionsSettingKey;

/**
 * TOP 専用 SEO 設定の管理保存検証
 */
final readonly class TopPageSeoService
{
    private const int META_TITLE_MAX = 255;

    private const int META_DESCRIPTION_MAX = 500;

    /**
     * @param TopSettingsTranslatableCodec    $codec           TOP translatable encode/decode
     * @param TranslatableWireLocaleAllowList $localeAllowList 既存 locale 込み許可
     */
    public function __construct(
        private TopSettingsTranslatableCodec $codec,
        private TranslatableWireLocaleAllowList $localeAllowList,
    ) {}

    /**
     * 管理画面保存時の TOP SEO 検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot      $snapshot 保存前 snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings, SettingSnapshot $snapshot): array
    {
        $errors = [];

        foreach ([
            TopSectionsSettingKey::MetaTitle->value => self::META_TITLE_MAX,
            TopSectionsSettingKey::MetaDescription->value => self::META_DESCRIPTION_MAX,
        ] as $key => $max) {
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $map = $this->codec->decodeStoredText((string) $settings[$key]);
            $allowed = $this->localeAllowList->includingExistingMap(
                $this->codec->decodeStoredText($snapshot->get($key)),
            );
            $fieldErrors = $this->codec->validateLocaleMapLengths($map, $max, $allowed);
            if ($fieldErrors !== []) {
                $errors[$key] = $fieldErrors;
            }
        }

        return $errors;
    }
}
