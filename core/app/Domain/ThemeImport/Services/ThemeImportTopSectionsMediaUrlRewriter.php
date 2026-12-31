<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Support\ThemeImportMediaPath;
use JsonException;

/**
 * TOP sections JSON 内のテーマ media パスを CMS Media 公開 URL へ直す
 */
final class ThemeImportTopSectionsMediaUrlRewriter
{
    /**
     * JSON 内の /themes/{slug}/media/... および相対 media/... を置き換える
     *
     * @param  string                $topSectionsJson   TOP sections JSON
     * @param  string                $slug              取込テーマ slug
     * @param  array<string, string> $urlByRelativePath Parts 相対パスから Media 公開 URL
     */
    public function rewrite(
        string $topSectionsJson,
        string $slug,
        array $urlByRelativePath,
    ): string {
        if ($urlByRelativePath === [] || trim($topSectionsJson) === '') {
            return $topSectionsJson;
        }

        try {
            $decoded = json_decode($topSectionsJson, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return $this->rewriteRawString($topSectionsJson, $slug, $urlByRelativePath);
        }

        if (! is_array($decoded)) {
            return $this->rewriteRawString($topSectionsJson, $slug, $urlByRelativePath);
        }

        $rewritten = $this->rewriteValue($decoded, $slug, $urlByRelativePath);

        try {
            return json_encode(
                $rewritten,
                JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES,
            );
        } catch (JsonException) {
            return $topSectionsJson;
        }
    }

    /**
     * 値を再帰的に書き換える
     *
     * @param  mixed                 $value             対象
     * @param  string                $slug              テーマ slug
     * @param  array<string, string> $urlByRelativePath 相対パスから Media URL
     */
    private function rewriteValue(
        mixed $value,
        string $slug,
        array $urlByRelativePath,
    ): mixed {
        if (is_string($value)) {
            return $this->rewriteRawString($value, $slug, $urlByRelativePath);
        }

        if (! is_array($value)) {
            return $value;
        }

        $out = [];
        foreach ($value as $key => $child) {
            $out[$key] = $this->rewriteValue($child, $slug, $urlByRelativePath);
        }

        return $out;
    }

    /**
     * 生文字列のパス置換（長いキーから）
     *
     * @param  string                $text              対象
     * @param  string                $slug              テーマ slug
     * @param  array<string, string> $urlByRelativePath 相対パスから Media URL
     */
    private function rewriteRawString(
        string $text,
        string $slug,
        array $urlByRelativePath,
    ): string {
        $replacements = [];
        foreach ($urlByRelativePath as $relativePath => $storageUrl) {
            if (! ThemeImportMediaPath::isValidRelativePath($relativePath)) {
                continue;
            }

            $themeUrl = ThemeImportMediaPath::publicUrl($slug, $relativePath);
            $replacements[$themeUrl] = $storageUrl;
            $replacements[$relativePath] = $storageUrl;
            $replacements['./'.$relativePath] = $storageUrl;
        }

        uksort(
            $replacements,
            static fn (string $left, string $right): int => strlen($right) <=> strlen($left),
        );

        $out = $text;
        foreach ($replacements as $from => $to) {
            $out = str_replace($from, $to, $out);
        }

        return $out;
    }
}
