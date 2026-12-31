<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Lang;

/**
 * 公開 Web / 会員 API の表示言語（Public locale 軸）の正規化・適用
 *
 * 辞書ファイル名は {@see self::DICTIONARY_FILE}（Admin locale の admin.php とは独立）。
 */
final class PublicLocale
{
    private const string FALLBACK = 'ja';

    private const string DICTIONARY_FILE = 'public.php';

    /** 未対応 locale の既定コード */
    public static function fallback(): string
    {
        return self::FALLBACK;
    }

    /**
     * lang/{locale}/public.php が存在する locale 一覧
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
            if ($code !== '' && AdminLocale::isValidLocaleTag($code)) {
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
     * 許可リスト内でロケールを正規化する
     *
     * @param  string|null  $value   入力ロケール
     * @param  list<string> $allowed 許可コード
     */
    public static function normalizeWithin(?string $value, array $allowed): string
    {
        if ($allowed === []) {
            return self::FALLBACK;
        }

        if ($value !== null && $value !== '' && in_array($value, $allowed, true)) {
            return $value;
        }

        if (in_array(self::FALLBACK, $allowed, true)) {
            return self::FALLBACK;
        }

        return $allowed[0];
    }

    /**
     * 指定コードの表示名（public.locales から。無ければ code を返す）
     *
     * @param  list<string> $codes Locale コード
     * @return list<array{code: string, label: string}>
     */
    public static function availableLocalesWithLabelsForCodes(array $codes): array
    {
        $out = [];
        foreach ($codes as $code) {
            $labels = Lang::get('public.locales', [], $code);
            $label = is_array($labels) && isset($labels[$code]) && is_string($labels[$code])
                ? $labels[$code]
                : $code;
            $out[] = ['code' => $code, 'label' => $label];
        }

        return $out;
    }

    /**
     * 会員 API パスか（`/api/member/*`）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public static function isMemberApiPath(Request $request): bool
    {
        return str_starts_with($request->path(), 'api/member');
    }

    /**
     * 公開フォーム API パスか（`/api/forms/*`）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public static function isPublicFormsApiPath(Request $request): bool
    {
        return str_starts_with($request->path(), 'api/forms');
    }

    /**
     * EC 公開 API パスか（`/api/public/ec/*`）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public static function isPublicEcApiPath(Request $request): bool
    {
        return str_starts_with($request->path(), 'api/public/ec');
    }

    /**
     * Public locale を適用すべき API パスか（会員・公開フォーム・EC 公開）
     *
     * @param  Request $request HTTP リクエスト.
     */
    public static function shouldApply(Request $request): bool
    {
        return self::isMemberApiPath($request)
            || self::isPublicFormsApiPath($request)
            || self::isPublicEcApiPath($request);
    }

    /**
     * 指定 locale を App に適用し、public.validation を validation 名前空間へ merge する
     *
     * @param  string|null $locale 適用する locale コード（省略時は {@see fallback()}）.
     */
    public static function apply(?string $locale = null): void
    {
        $resolved = self::normalize($locale ?? self::FALLBACK);
        app()->setLocale($resolved);

        $validation = Lang::get('public.validation');
        if (is_array($validation) && $validation !== []) {
            $lines = [];
            foreach ($validation as $key => $value) {
                $lines["validation.{$key}"] = $value;
            }
            Lang::addLines($lines, $resolved);
        }
    }
}
