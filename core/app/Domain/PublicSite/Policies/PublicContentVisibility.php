<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Policies;

use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\Visibility;

/**
 * 公開コンテンツの閲覧可否
 */
final class PublicContentVisibility
{
    /**
     * @param PublicSiteViewer $viewer   閲覧者
     * @param SettingSnapshot  $settings 設定snapshot
     */
    public function canViewMemberOnly(
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
    ): bool {
        return $settings->get('member_enabled', '1') === '1'
            && $viewer->authenticated;
    }

    /**
     * @param Visibility       $visibility 公開範囲
     * @param PublicSiteViewer $viewer     閲覧者
     * @param SettingSnapshot  $settings   設定snapshot
     */
    public function isVisible(
        Visibility $visibility,
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
    ): bool {
        return $visibility === Visibility::Public
            || $this->canViewMemberOnly($viewer, $settings);
    }
}
