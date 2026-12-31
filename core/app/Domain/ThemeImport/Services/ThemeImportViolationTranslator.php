<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeImport\Enums\ThemeImportCliPrefix;
use JsonException;

/**
 * テーマ取込 CLI の機械可読行を管理画面向け文言へ変換する
 */
final class ThemeImportViolationTranslator
{
    /**
     * violation 一覧を現在の App ロケールで翻訳する
     *
     * @param  list<string> $violations CLI から抽出した violation 行
     * @return list<string>
     */
    public function translateList(array $violations): array
    {
        return array_map(
            fn (string $violation): string => $this->translatePrefixed(
                $violation,
                ThemeImportCliPrefix::Violation,
                'violations',
            ),
            $violations,
        );
    }

    /**
     * 警告一覧を現在の App ロケールで翻訳する
     *
     * @param  list<string> $warnings CLI から抽出した警告行
     * @return list<string>
     */
    public function translateWarningList(array $warnings): array
    {
        return array_map(
            fn (string $warning): string => $this->translatePrefixed(
                $warning,
                ThemeImportCliPrefix::Warning,
                'warnings',
            ),
            $warnings,
        );
    }

    /**
     * 1 件の violation を翻訳する
     *
     * @param string $violation CLI violation 行
     */
    public function translateOne(string $violation): string
    {
        return $this->translatePrefixed(
            $violation,
            ThemeImportCliPrefix::Violation,
            'violations',
        );
    }

    /**
     * プレフィックス付き 1 行を辞書キーで翻訳する
     *
     * @param string               $line       CLI 行
     * @param ThemeImportCliPrefix $prefix     行プレフィックス
     * @param string               $dictionary Violations または warnings の辞書キー
     */
    private function translatePrefixed(
        string $line,
        ThemeImportCliPrefix $prefix,
        string $dictionary,
    ): string {
        $unknownKey = 'admin.ui.settings.themeImport.'.$dictionary.'.unknown';
        $payload = $this->parsePayload($line, $prefix);
        if ($payload === null) {
            return $this->interpolateBraces(
                (string) trans($unknownKey),
                ['message' => $line],
            );
        }

        $code = $payload['code'];
        unset($payload['code']);

        $key = 'admin.ui.settings.themeImport.'.$dictionary.'.'.$code;
        $translated = trans($key, $payload);

        if ($translated === $key) {
            return $this->interpolateBraces(
                (string) trans($unknownKey),
                ['message' => $line],
            );
        }

        return $this->interpolateBraces((string) $translated, $payload);
    }

    /**
     * 管理辞書の `{key}` プレースホルダを置換する
     *
     * @param  string                $text   翻訳文字列
     * @param  array<string, string> $params 置換パラメータ
     */
    private function interpolateBraces(string $text, array $params): string
    {
        foreach ($params as $key => $value) {
            $replaced = str_replace('{'.$key.'}', $value, $text);
            if (is_string($replaced)) {
                $text = $replaced;
            }
        }

        return $text;
    }

    /**
     * 機械可読行をパースする
     *
     * @param  string               $line   CLI 行
     * @param  ThemeImportCliPrefix $prefix 行プレフィックス
     * @return array<string, string>|null
     */
    private function parsePayload(string $line, ThemeImportCliPrefix $prefix): ?array
    {
        $json = $this->extractPrefixedJson($line, $prefix);
        if ($json === null) {
            return null;
        }

        return $this->decodeViolationPayload($json);
    }

    /**
     * プレフィックス行から JSON 本文を取り出す
     *
     * @param string               $line   CLI 行
     * @param ThemeImportCliPrefix $prefix 行プレフィックス
     */
    private function extractPrefixedJson(string $line, ThemeImportCliPrefix $prefix): ?string
    {
        $json = $prefix->payloadJson($line);
        if ($json === null || ! str_starts_with($json, '{')) {
            return null;
        }

        return $json;
    }

    /**
     * JSON 本文をペイロードへデコードする
     *
     * @param  string $json JSON 本文
     * @return array<string, string>|null
     */
    private function decodeViolationPayload(string $json): ?array
    {
        try {
            $decoded = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }

        if (! is_array($decoded) || ! isset($decoded['code']) || ! is_string($decoded['code'])) {
            return null;
        }

        $payload = ['code' => $decoded['code']];
        foreach ($decoded as $key => $value) {
            if ($key === 'code' || ! is_string($key) || ! is_scalar($value)) {
                continue;
            }

            $payload[$key] = (string) $value;
        }

        return $payload;
    }
}
