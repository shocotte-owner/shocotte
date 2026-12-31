<?php

declare(strict_types=1);

namespace App\Providers;

use App\Contracts\AdminLangOverlayMerger;
use App\Contracts\AdminMediaUsageContributor;
use App\Contracts\PublishedMediaVisibilityContributor;
use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Media\Policies\PublicMediaAccessPolicy;
use App\Domain\Media\Services\MediaModuleUsageAppender;
use App\Domain\Member\Builders\MemberPasswordResetUrl;
use App\Domain\Module\Services\ModuleLangOverlayService;
use App\Models\User;
use App\Support\E2eRuntimeGuard;
use App\Support\TranslatableAttributeWire;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

/**
 * アプリケーション全体のサービス登録
 */
class AppServiceProvider extends ServiceProvider
{
    /**
     * サービス登録
     */
    public function register(): void
    {
        $this->app->singleton(AdminLangOverlayMerger::class, ModuleLangOverlayService::class);
        $this->app->scoped(PublicLocaleConfigService::class);
        $this->app->when(PublicMediaAccessPolicy::class)
            ->needs('$visibilityContributors')
            ->giveTagged(PublishedMediaVisibilityContributor::class);
        $this->app->when(MediaModuleUsageAppender::class)
            ->needs('$contributors')
            ->giveTagged(AdminMediaUsageContributor::class);
    }

    /**
     * プロバイダの起動処理
     *
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param PublicLocaleConfigService  $publicLocaleConfig  公開 locale 設定
     * @param ModuleLangOverlayService   $langOverlays        モジュール翻訳オーバーレイ
     */
    public function boot(
        TranslatableContentService $translatableContent,
        PublicLocaleConfigService $publicLocaleConfig,
        ModuleLangOverlayService $langOverlays,
    ): void {
        E2eRuntimeGuard::assertE2eEnvironmentUsesSqlite();

        TranslatableAttributeWire::bind($translatableContent, $publicLocaleConfig);

        $langOverlays->syncFromInstalledModules();

        ResetPassword::createUrlUsing(function (User $user, string $token): string {
            return MemberPasswordResetUrl::for($user, $token);
        });
    }
}
