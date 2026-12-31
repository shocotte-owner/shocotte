<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Lang;

/** 管理 API（/api/admin/*）の表示言語（Admin locale 軸）の正規化・適用 */
final class AdminLocale
{
    public const string FALLBACK = 'ja';

    public const string DICTIONARY_FILE = 'admin.php';

    /**
     * lang/{locale}/admin.php が存在する locale 一覧
     *
     * @return list<string>
     */
    public static function availableCodes(): array
    {
        $pattern = lang_path('*'.DIRECTORY_SEPARATOR.self::DICTIONARY_FILE);
        $files = glob($pattern);

        if ($files === false) {
            return [self::FALLBACK];
        }

        $codes = [];
        foreach ($files as $file) {
            $code = basename(dirname($file));
            if ($code !== '' && self::isValidLocaleTag($code)) {
                $codes[] = $code;
            }
        }

        sort($codes);

        return $codes !== [] ? $codes : [self::FALLBACK];
    }

    /**
     * ロケールコードを正規化（未対応値はフォールバック）
     *
     * @param  string|null $value 入力ロケール.
     */
    public static function normalize(?string $value): string
    {
        $available = self::availableCodes();

        if ($value !== null && $value !== '' && in_array($value, $available, true)) {
            return $value;
        }

        if (in_array(self::FALLBACK, $available, true)) {
            return self::FALLBACK;
        }

        return $available[0];
    }

    /**
     * 管理画面の既定 locale（APP_LOCALE。管理 default 専用）
     */
    public static function defaultLocale(): string
    {
        $raw = config('app.admin_default_locale', self::FALLBACK);

        return self::normalize(is_string($raw) ? $raw : null);
    }

    /**
     * 指定 locale を App に適用し、admin.validation を validation 名前空間へ merge する
     *
     * モジュール翻訳オーバーレイは載しない。管理 API では AdminLocaleApplicationService を使う
     *
     * @param  string $locale 適用する locale コード.
     */
    public static function apply(string $locale): void
    {
        $resolved = self::normalize($locale);
        app()->setLocale($resolved);

        $validation = Lang::get('admin.validation');
        if (is_array($validation) && $validation !== []) {
            $lines = [];
            foreach ($validation as $key => $value) {
                $lines["validation.{$key}"] = $value;
            }
            Lang::addLines($lines, $resolved);
        }
    }

    /**
     * 本体 admin を読み込み、モジュール翻訳オーバーレイを載せたあと validation を merge する
     *
     * @param string                 $locale        適用する locale コード
     * @param callable(string): void $mergeOverlays Locale を受け取り admin へオーバーレイを載せる
     */
    public static function applyWithOverlays(string $locale, callable $mergeOverlays): void
    {
        $resolved = self::normalize($locale);
        app()->setLocale($resolved);

        Lang::get('admin');
        $mergeOverlays($resolved);

        $validation = Lang::get('admin.validation');
        if (is_array($validation) && $validation !== []) {
            $lines = [];
            foreach ($validation as $key => $value) {
                $lines["validation.{$key}"] = $value;
            }
            Lang::addLines($lines, $resolved);
        }
    }

    /**
     * 利用可能 locale の表示名（admin.locales から。無ければ code を返す）
     *
     * @return list<array{code: string, label: string}>
     */
    public static function availableLocalesWithLabels(): array
    {
        $out = [];
        foreach (self::availableCodes() as $code) {
            $labels = Lang::get('admin.locales', [], $code);
            $label = is_array($labels) && isset($labels[$code]) && is_string($labels[$code])
                ? $labels[$code]
                : $code;
            $out[] = ['code' => $code, 'label' => $label];
        }

        return $out;
    }

    /**
     * 管理 API パスか（`/api/admin/*`）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public static function isAdminApiPath(Request $request): bool
    {
        return str_starts_with($request->path(), 'api/admin');
    }

    /**
     * BCP-47 簡易タグ（2–8 文字 alpha + 任意セグメント）
     *
     * @param  string $raw ロケールタグ候補.
     */
    public static function isValidLocaleTag(string $raw): bool
    {
        $s = trim($raw);
        if ($s === '' || strlen($s) > 64) {
            return false;
        }

        return (bool) preg_match('/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/', $s);
    }
}
