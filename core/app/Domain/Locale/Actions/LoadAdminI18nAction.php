<?php

declare(strict_types=1);

namespace App\Domain\Locale\Actions;

use App\Domain\Locale\Dto\AdminI18nResult;
use App\Domain\Locale\Services\AdminBrandNameService;
use App\Domain\Locale\Services\AdminLocaleApplicationService;
use App\Domain\Locale\Services\AdminLocaleService;
use App\Models\User;
use App\Support\AdminListPerPage;
use App\Support\AdminLocale;
use Illuminate\Support\Facades\Lang;

/** 管理 i18n 辞書とメタを組み立てる */
final readonly class LoadAdminI18nAction
{
    /**
     * @param  AdminLocaleService            $adminLocale      管理 locale 解決
     * @param  AdminLocaleApplicationService $localeApplicator オーバーレイ込み適用
     * @param  AdminBrandNameService         $brandName        管理画面に表示する製品名
     */
    public function __construct(
        private AdminLocaleService $adminLocale,
        private AdminLocaleApplicationService $localeApplicator,
        private AdminBrandNameService $brandName,
    ) {}

    /**
     * @param  User|null $user 操作者
     */
    public function execute(?User $user): AdminI18nResult
    {
        $locale = $this->adminLocale->resolve($user);
        $this->localeApplicator->apply($locale);

        $translations = Lang::get('admin');
        if (! is_array($translations)) {
            $translations = [];
        }

        return new AdminI18nResult(
            locale: $locale,
            appLocale: AdminLocale::defaultLocale(),
            appTimezone: (string) config('app.timezone', 'UTC'),
            availableLocales: AdminLocale::availableLocalesWithLabels(),
            listPerPage: [
                'allowed' => AdminListPerPage::allowed(),
                'default' => AdminListPerPage::default(),
            ],
            translations: $this->brandName->apply($translations),
        );
    }
}
