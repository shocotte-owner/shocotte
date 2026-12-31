<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Enums;

use JsonException;

/**
 * テーマ取込 CLI のメタプレフィックス
 *
 * TOP セクション JSON は HTML 本文を含むため、1 行に収まらないことがある
 */
enum ThemeImportCliPrefix: string
{
    case Violation = 'SHOCOTTE_VIOLATION:';
    case Warning = 'SHOCOTTE_WARNING:';
    case TopSections = 'SHOCOTTE_TOP_SECTIONS:';

    /**
     * 1 行からプレフィックス直後の JSON 本文を取る
     *
     * @param string $line CLI 1 行
     */
    public function payloadJson(string $line): ?string
    {
        $trimmed = trim($line);
        if (! str_starts_with($trimmed, $this->value)) {
            return null;
        }

        return $this->scanJsonValue($trimmed, strlen($this->value));
    }

    /**
     * 出力全体から最初の完全な JSON 本文を取る
     *
     * `\R` で行分割しない。プレフィックス直後の `[` だけで切ると不正 JSON になる
     *
     * @param string $output CLI 標準出力・標準エラー
     */
    public function firstPayloadJson(string $output): ?string
    {
        $needle = $this->value;
        $needleLength = strlen($needle);
        $offset = 0;

        while (($pos = strpos($output, $needle, $offset)) !== false) {
            $json = $this->scanJsonValue($output, $pos + $needleLength);
            if ($json !== null) {
                return $json;
            }

            $offset = $pos + $needleLength;
        }

        return null;
    }

    /**
     * 出力全体から完全な JSON 本文をすべて取る
     *
     * @param  string $output CLI 標準出力・標準エラー
     * @return list<string>
     */
    public function allPayloadJson(string $output): array
    {
        $needle = $this->value;
        $needleLength = strlen($needle);
        $offset = 0;
        $payloads = [];

        while (($pos = strpos($output, $needle, $offset)) !== false) {
            $json = $this->scanJsonValue($output, $pos + $needleLength);
            if ($json !== null) {
                $payloads[] = $json;
                $offset = $pos + $needleLength + strlen($json);

                continue;
            }

            $offset = $pos + $needleLength;
        }

        return $payloads;
    }

    /**
     * 位置以降の最初の JSON 値を切り出す
     *
     * @param string  $source 探索対象
     * @param integer $from   プレフィックス直後の位置
     */
    private function scanJsonValue(string $source, int $from): ?string
    {
        $length = strlen($source);
        $index = $this->skipAsciiWhitespace($source, $from, $length);
        if ($index >= $length) {
            return null;
        }

        $end = match ($source[$index]) {
            '"' => $this->scanJsonStringEnd($source, $index, $length),
            '{', '[' => $this->scanJsonStructureEnd($source, $index, $length),
            default => $this->scanJsonLiteralEnd($source, $index, $length),
        };
        if ($end === null) {
            return null;
        }

        $json = substr($source, $index, $end - $index);

        try {
            json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }

        return $json;
    }

    /**
     * ASCII 空白を読み飛ばす
     *
     * @param string  $source 探索対象
     * @param integer $from   開始位置
     * @param integer $length 文字列長
     */
    private function skipAsciiWhitespace(string $source, int $from, int $length): int
    {
        $index = $from;
        while ($index < $length && str_contains(" \t\n\r", $source[$index])) {
            $index++;
        }

        return $index;
    }

    /**
     * JSON 文字列の終端の次を返す
     *
     * @param string  $source 探索対象
     * @param integer $start  開始の引用符
     * @param integer $length 文字列長
     */
    private function scanJsonStringEnd(string $source, int $start, int $length): ?int
    {
        $escape = false;
        for ($index = $start + 1; $index < $length; $index++) {
            $char = $source[$index];
            $outcome = match (true) {
                $escape => 'consume-escape',
                $char === '\\' => 'mark-escape',
                $char === '"' => 'close',
                default => 'continue',
            };
            $escape = $outcome === 'mark-escape';
            if ($outcome === 'close') {
                return $index + 1;
            }
        }

        return null;
    }

    /**
     * JSON 配列・オブジェクトの終端の次を返す
     *
     * @param string  $source 探索対象
     * @param integer $start  開始の括弧
     * @param integer $length 文字列長
     */
    private function scanJsonStructureEnd(string $source, int $start, int $length): ?int
    {
        $depth = 0;
        $inString = false;
        $escape = false;

        for ($index = $start; $index < $length; $index++) {
            $state = $this->advanceJsonStructureScan(
                $source[$index],
                $inString,
                $escape,
                $depth,
            );
            $inString = $state['inString'];
            $escape = $state['escape'];
            $depth = $state['depth'];
            if ($state['ended']) {
                return $index + 1;
            }
        }

        return null;
    }

    /**
     * 配列・オブジェクト走査の 1 文字分
     *
     * @param  string  $char     現在文字
     * @param  boolean $inString 文字列内か
     * @param  boolean $escape   直前がバックスラッシュか
     * @param  integer $depth    括弧の深さ
     * @return array{inString: bool, escape: bool, depth: int, ended: bool}
     */
    private function advanceJsonStructureScan(
        string $char,
        bool $inString,
        bool $escape,
        int $depth,
    ): array {
        if ($inString) {
            return match (true) {
                $char === '\\' => [
                    'inString' => true,
                    'escape' => true,
                    'depth' => $depth,
                    'ended' => false,
                ],
                $char === '"' => [
                    'inString' => false,
                    'escape' => false,
                    'depth' => $depth,
                    'ended' => false,
                ],
                default => [
                    'inString' => true,
                    'escape' => false,
                    'depth' => $depth,
                    'ended' => false,
                ],
            };
        }

        $newDepth = match ($char) {
            '{', '[' => $depth + 1,
            '}', ']' => $depth - 1,
            default => $depth,
        };

        return [
            'inString' => $char === '"',
            'escape' => false,
            'depth' => $newDepth,
            'ended' => ($char === '}' || $char === ']') && $newDepth === 0,
        ];
    }

    /**
     * JSON リテラル（true / false / null / 数値）の終端の次を返す
     *
     * @param string  $source 探索対象
     * @param integer $start  開始位置
     * @param integer $length 文字列長
     */
    private function scanJsonLiteralEnd(string $source, int $start, int $length): ?int
    {
        $index = $start;
        while ($index < $length) {
            $char = $source[$index];
            if (str_contains(" \t\n\r,]}", $char)) {
                break;
            }
            $index++;
        }

        return $index === $start ? null : $index;
    }
}
