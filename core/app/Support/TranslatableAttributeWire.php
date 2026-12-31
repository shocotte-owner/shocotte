<?php

declare(strict_types=1);

namespace App\Support;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Locale\Services\TranslatableContentService;
use Illuminate\Http\Request;
use LogicException;

/**
 * 記事・固定ページの translatable 属性を Wire 向けに整形する
 */
final class TranslatableAttributeWire
{
    private static ?self $instance = null;

    /**
     * 依存注入
     *
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param PublicLocaleConfigService  $publicLocaleConfig  公開 locale 設定
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * アプリケーション起動時に登録する
     *
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param PublicLocaleConfigService  $publicLocaleConfig  公開 locale 設定
     */
    public static function bind(
        TranslatableContentService $translatableContent,
        PublicLocaleConfigService $publicLocaleConfig,
    ): void {
        self::$instance = new self($translatableContent, $publicLocaleConfig);
    }

    /**
     * 管理 Wire 向けに translatable 値を整形する
     *
     * @param array<string, string>|null $stored
     * @return string|array<string, string>|null
     */
    public static function formatForAdmin(?array $stored): string|array|null
    {
        return self::requireInstance()->translatableContent->formatForAdminWire($stored);
    }

    /**
     * 管理一覧・ラベル表示向けに主言語の 1 文字列へ解決する
     *
     * @param array<string, string>|null $stored
     */
    public static function resolvePrimaryForAdmin(?array $stored): ?string
    {
        return self::requireInstance()->translatableContent->resolvePrimaryString($stored);
    }

    /**
     * 管理一覧のタクソノミー表示向けに Admin locale の 1 文字列へ解決する
     *
     * @param array<string, string>|null $stored
     */
    public static function resolveForAdminLocale(?array $stored): ?string
    {
        return self::requireInstance()->translatableContent->resolveForAdminLocale($stored);
    }

    /**
     * 訪問者 locale で translatable 値を 1 文字列に解決する
     *
     * @param array<string, string>|null $stored  保存済み locale マップ
     * @param Request                    $request HTTP リクエスト
     */
    public static function resolveForRequest(?array $stored, Request $request): ?string
    {
        $instance = self::requireInstance();

        return $instance->translatableContent->resolveString(
            $stored,
            self::resolveVisitorLocaleFromRequest($request),
        );
    }

    /**
     * 訪問者 locale で translatable 値を 1 文字列に解決する
     *
     * @param array<string, string>|null $stored        保存済み locale マップ
     * @param string                     $visitorLocale 訪問者 locale
     */
    public static function resolveForVisitorLocale(?array $stored, string $visitorLocale): ?string
    {
        return self::requireInstance()->translatableContent->resolveString(
            $stored,
            $visitorLocale,
        );
    }

    /**
     * HTTP リクエストから訪問者 locale を解決する
     *
     * @param Request $request HTTP リクエスト
     */
    public static function resolveVisitorLocaleFromRequest(Request $request): string
    {
        return self::requireInstance()->publicLocaleConfig->resolveFromRequest($request);
    }

    /**
     * 登録済みインスタンスを返す
     */
    private static function requireInstance(): self
    {
        if (self::$instance === null) {
            throw new LogicException('TranslatableAttributeWire is not bound.');
        }

        return self::$instance;
    }
}
