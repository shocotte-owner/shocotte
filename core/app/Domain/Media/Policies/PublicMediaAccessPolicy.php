<?php

declare(strict_types=1);

namespace App\Domain\Media\Policies;

use App\Contracts\PublishedMediaVisibilityContributor;
use App\Domain\Media\Services\MediaUsageResolver;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Policies\PublicContentVisibility;
use App\Domain\Setting\Services\SettingReadService;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * 公開サイト向けメディア配信の可否（今出ている運用 HTML の参照 + 公開範囲）
 */
final readonly class PublicMediaAccessPolicy
{
    /**
     * @param MediaUsageResolver                            $mediaUsageResolver     メディア参照解決
     * @param PublicContentVisibility                       $contentVisibility      公開範囲判定
     * @param SettingReadService                            $settingReadService     サイト設定
     * @param iterable<PublishedMediaVisibilityContributor> $visibilityContributors モジュール等の追加参照
     */
    public function __construct(
        private MediaUsageResolver $mediaUsageResolver,
        private PublicContentVisibility $contentVisibility,
        private SettingReadService $settingReadService,
        private iterable $visibilityContributors = [],
    ) {}

    /**
     * 配信してよい path か（不可のときは 404 で秘匿）
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $path    Public disk 相対パス（例: media/foo.mp4）
     */
    public function canServe(Request $request, string $path): bool
    {
        if (! str_starts_with($path, 'media/')) {
            return false;
        }

        $user = $request->user();
        if ($user instanceof User && $user->canAccessBackend()) {
            return true;
        }

        $visibilities = $this->mediaUsageResolver->publishedContentVisibilitiesForPath($path);
        foreach ($this->visibilityContributors as $contributor) {
            foreach ($contributor->visibilitiesForPath($path) as $visibility) {
                $visibilities[] = $visibility;
            }
        }
        if ($visibilities === []) {
            return false;
        }

        $viewer = new PublicSiteViewer($user !== null);
        $settings = $this->settingReadService->snapshot();

        foreach ($visibilities as $visibility) {
            if ($this->contentVisibility->isVisible($visibility, $viewer, $settings)) {
                return true;
            }
        }

        return false;
    }
}
