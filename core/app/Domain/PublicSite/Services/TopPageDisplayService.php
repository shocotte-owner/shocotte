<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Page\Services\PageReadService;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Enums\TopSectionsSettingKey;

/**
 * TOP 表示モードと固定ページ slug の管理保存検証
 */
final readonly class TopPageDisplayService
{
    /**
     * @param PageReadService $pageRead 固定ページ読取
     */
    public function __construct(private PageReadService $pageRead) {}

    /**
     * 管理画面保存時の表示モード検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(array $settings): array
    {
        $displayKey = TopSectionsSettingKey::Display->value;
        $slugKey = TopSectionsSettingKey::Slug->value;
        if (! array_key_exists($displayKey, $settings) && ! array_key_exists($slugKey, $settings)) {
            return [];
        }

        $errors = [];
        $rawDisplay = array_key_exists($displayKey, $settings)
            ? (string) $settings[$displayKey]
            : TopPageMode::Sections->value;

        if (
            array_key_exists($displayKey, $settings)
            && TopPageMode::tryFrom($rawDisplay) === null
        ) {
            $errors[$displayKey] = [__('admin.settings_validation.top_page_display_invalid')];
        }

        if (TopPageMode::fromSetting($rawDisplay) !== TopPageMode::Page) {
            return $errors;
        }

        $slug = trim((string) ($settings[$slugKey] ?? ''));
        if ($slug === '') {
            $errors[$slugKey] = [__('admin.settings_validation.top_page_slug_required')];

            return $errors;
        }

        if ($this->pageRead->findPublishedBySlug($slug) === null) {
            $errors[$slugKey] = [__('admin.settings_validation.top_page_slug_unpublished')];
        }

        return $errors;
    }
}
