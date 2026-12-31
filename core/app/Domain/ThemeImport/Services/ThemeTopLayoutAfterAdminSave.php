<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\Setting\Dto\SettingSnapshot;

/**
 * 管理設定保存後の TOP アーカイブ退避・復元
 */
final readonly class ThemeTopLayoutAfterAdminSave
{
    private const string ACTIVE_THEME_KEY = 'active_theme';

    private const string FALLBACK_THEME_SLUG = 'default';

    /**
     * @param ThemeTopLayoutArchiveService $topLayoutArchive TOP アーカイブ
     */
    public function __construct(
        private ThemeTopLayoutArchiveService $topLayoutArchive,
    ) {}

    /**
     * 設定保存後に呼ぶ。active_theme が変わったときだけ退避して復元する
     *
     * @param SettingSnapshot $before 保存前 snapshot
     * @param SettingSnapshot $after  保存後 snapshot
     */
    public function runAfterPersist(SettingSnapshot $before, SettingSnapshot $after): void
    {
        $fromSlug = $this->themeSlug($before);
        $toSlug = $this->themeSlug($after);
        if ($fromSlug === $toSlug) {
            return;
        }

        $this->topLayoutArchive->archiveFromSnapshot($fromSlug, $before);
        $this->topLayoutArchive->restoreLive($toSlug);
    }

    /**
     * snapshot の active_theme。空は default
     *
     * @param SettingSnapshot $snapshot 設定 snapshot
     */
    private function themeSlug(SettingSnapshot $snapshot): string
    {
        $slug = trim((string) $snapshot->get(self::ACTIVE_THEME_KEY, self::FALLBACK_THEME_SLUG));

        return $slug === '' ? self::FALLBACK_THEME_SLUG : $slug;
    }
}
