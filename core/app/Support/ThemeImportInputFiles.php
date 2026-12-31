<?php

declare(strict_types=1);

namespace App\Support;

/**
 * テーマ import で受理する部品 HTML ファイル名（catalog.ts と整合）
 */
final class ThemeImportInputFiles
{
    private const string REQUIRED_LAYOUT_SHELL = 'layout.shell.html';

    /**
     * 取り込みパッケージに必須のメタファイル名
     */
    public static function manifestFileName(): string
    {
        return ThemeImportManifest::FILE_NAME;
    }

    /**
     * メタファイルかどうか
     *
     * @param  string $fileName アップロード元ファイル名
     */
    public static function isManifestFileName(string $fileName): bool
    {
        return $fileName === self::manifestFileName();
    }

    /** @var list<string> */
    private const array ALLOWED = [
        self::REQUIRED_LAYOUT_SHELL,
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
    ];

    /**
     * 必須部品 layout.shell の入力ファイル名
     */
    public static function requiredLayoutShellFileName(): string
    {
        return self::REQUIRED_LAYOUT_SHELL;
    }

    /**
     * ファイル名がカタログに存在するか
     *
     * @param  string $fileName アップロード元ファイル名
     */
    public static function isAllowed(string $fileName): bool
    {
        return in_array($fileName, self::ALLOWED, true);
    }

    /**
     * 取込 multipart で受理する名前か（部品 HTML・メタ・TOP キャプチャ・テーマメディア）
     *
     * @param  string $fileName アップロード元ファイル名または相対パス
     */
    public static function isAllowedUploadName(string $fileName): bool
    {
        if (self::isManifestFileName($fileName)) {
            return true;
        }

        if (self::isAllowed($fileName)) {
            return true;
        }

        if (ThemePreviewTop::isCandidateFileName($fileName)) {
            return true;
        }

        if (ThemeTokensAppend::isFileName($fileName)) {
            return true;
        }

        return ThemeImportMediaPath::isValidRelativePath($fileName);
    }
}
