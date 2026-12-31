<?php

declare(strict_types=1);

namespace App\Support;

/**
 * テーマ取込で未提供のページ部品と ThemePackage.pages キーの対応
 */
final class ThemeImportFallbackPages
{
    /**
     * 入力 HTML ファイル名 → ThemePackage.pages / memberPages のフォールバックキー（layout.shell を除く）
     *
     * @var array<string, string>
     */
    private const array PAGE_FILE_TO_KEY = [
        'page.home.html' => 'home',
        'page.article-list.html' => 'articleList',
        'page.article-detail.html' => 'articleDetail',
        'page.static.html' => 'staticPage',
        'page.articles-hub.html' => 'articlesHub',
        'page.form.html' => 'formPage',
        'page.top.html' => 'topPage',
        'page.member-login.html' => 'memberLogin',
        'page.member-register.html' => 'memberRegister',
        'page.member-forgot-password.html' => 'memberForgotPassword',
        'page.member-reset-password.html' => 'memberResetPassword',
        'page.member-account.html' => 'memberAccount',
        'page.ec-product-list.html' => 'ecProductList',
        'page.ec-product-detail.html' => 'ecProductDetail',
        'page.ec-cart.html' => 'ecCart',
        'page.ec-checkout.html' => 'ecCheckout',
        'page.ec-order-complete.html' => 'ecOrderComplete',
        'page.ec-order-history.html' => 'ecOrderHistory',
        'page.ec-order-detail.html' => 'ecOrderDetail',
    ];

    /**
     * 未アップロードのページ部品に対応するフォールバックキー一覧を返す
     *
     * @param  list<string> $uploadedFileNames アップロードされた部品 HTML ファイル名
     * @return list<string>
     */
    public static function resolveMissingPageKeys(array $uploadedFileNames): array
    {
        $uploaded = [];
        foreach ($uploadedFileNames as $fileName) {
            $uploaded[basename($fileName)] = true;
        }

        $missing = [];
        foreach (self::PAGE_FILE_TO_KEY as $fileName => $pageKey) {
            if (! isset($uploaded[$fileName])) {
                $missing[] = $pageKey;
            }
        }

        return $missing;
    }
}
