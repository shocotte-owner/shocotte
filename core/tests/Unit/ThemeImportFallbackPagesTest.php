<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportFallbackPages;
use Tests\TestCase;

/** テーマ取込フォールバックページ解決 */
final class ThemeImportFallbackPagesTest extends TestCase
{
    /** layout のみのとき全ページ部品が欠落扱い */
    public function test_layout_only_marks_all_page_parts_missing(): void
    {
        $missing = ThemeImportFallbackPages::resolveMissingPageKeys([
            'layout.shell.html',
        ]);

        self::assertSame(
            [
                'home',
                'articleList',
                'articleDetail',
                'staticPage',
                'articlesHub',
                'formPage',
                'topPage',
                'memberLogin',
                'memberRegister',
                'memberForgotPassword',
                'memberResetPassword',
                'memberAccount',
                'ecProductList',
                'ecProductDetail',
                'ecCart',
                'ecCheckout',
                'ecOrderComplete',
                'ecOrderHistory',
                'ecOrderDetail',
            ],
            $missing,
        );
    }

    /** 全ページ部品が揃っているときは空 */
    public function test_all_page_parts_provided_returns_empty(): void
    {
        $missing = ThemeImportFallbackPages::resolveMissingPageKeys([
            'layout.shell.html',
            'page.home.html',
            'page.article-list.html',
            'page.article-detail.html',
            'page.static.html',
            'page.articles-hub.html',
            'page.form.html',
            'page.top.html',
            'page.member-login.html',
            'page.member-register.html',
            'page.member-forgot-password.html',
            'page.member-reset-password.html',
            'page.member-account.html',
            'page.ec-product-list.html',
            'page.ec-product-detail.html',
            'page.ec-cart.html',
            'page.ec-checkout.html',
            'page.ec-order-complete.html',
            'page.ec-order-history.html',
            'page.ec-order-detail.html',
        ]);

        self::assertSame([], $missing);
    }

    /** 公開ページだけ揃うと会員・EC キーが欠落 */
    public function test_public_pages_without_optional_parts_list_member_and_ec_fallbacks(): void
    {
        $missing = ThemeImportFallbackPages::resolveMissingPageKeys([
            'layout.shell.html',
            'page.home.html',
            'page.article-list.html',
            'page.article-detail.html',
            'page.static.html',
            'page.articles-hub.html',
            'page.form.html',
            'page.top.html',
        ]);

        self::assertSame(
            [
                'memberLogin',
                'memberRegister',
                'memberForgotPassword',
                'memberResetPassword',
                'memberAccount',
                'ecProductList',
                'ecProductDetail',
                'ecCart',
                'ecCheckout',
                'ecOrderComplete',
                'ecOrderHistory',
                'ecOrderDetail',
            ],
            $missing,
        );
    }

    /** 欠落キーはカタログ順で安定する */
    public function test_missing_keys_follow_catalog_order(): void
    {
        $missing = ThemeImportFallbackPages::resolveMissingPageKeys([
            'layout.shell.html',
            'page.home.html',
            'page.top.html',
        ]);

        self::assertSame(
            [
                'articleList',
                'articleDetail',
                'staticPage',
                'articlesHub',
                'formPage',
                'memberLogin',
                'memberRegister',
                'memberForgotPassword',
                'memberResetPassword',
                'memberAccount',
                'ecProductList',
                'ecProductDetail',
                'ecCart',
                'ecCheckout',
                'ecOrderComplete',
                'ecOrderHistory',
                'ecOrderDetail',
            ],
            $missing,
        );
    }
}
