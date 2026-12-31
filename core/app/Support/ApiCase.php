<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\AbstractPaginator;
use Illuminate\Support\Str;

/**
 * API Wire 形式（camelCase）と Laravel 内部（snake_case）のキー変換
 */
final class ApiCase
{
    /**
     * snake_case のキーだけを再帰的に camelCase 化し、言語コードなどの識別子は維持する
     *
     * @param  array<string, mixed> $data 変換元.
     * @return array<string, mixed>
     */
    public static function toCamelKeys(array $data): array
    {
        $out = [];

        foreach ($data as $key => $value) {
            $camelKey = is_string($key) && str_contains($key, '_') ? Str::camel($key) : $key;
            $out[$camelKey] = match (true) {
                is_array($value) => self::toCamelKeys($value),
                default => $value,
            };
        }

        return $out;
    }

    /**
     * Wire (camel) からモデル属性 (snake) だけを抽出する（浅い 1 階層）
     *
     * 列挙外のキーは含めない。
     *
     * @param  array<string, mixed> $wire            Wire 入力（camelCase）.
     * @param  array<int, string>   $modelAttributes Snake_case のモデル属性名.
     * @return array<string, mixed>
     */
    public static function mapModelInput(array $wire, array $modelAttributes): array
    {
        $mapped = [];

        foreach ($modelAttributes as $snake) {
            $camel = Str::camel($snake);

            if (! array_key_exists($camel, $wire)) {
                continue;
            }

            $mapped[$snake] = $wire[$camel];
        }

        return $mapped;
    }

    /**
     * 設定マップのキーを Setting.key（snake）に正規化する
     *
     * 登録済み設定キーの camel 別名だけ snake に戻す。snake キーと未知キーは含めない
     *
     * @param  array<string, mixed> $wireMap   Wire の settings マップ.
     * @param  array<int, string>   $snakeKeys 登録済み setting キー（snake）.
     * @return array<string, mixed>
     */
    public static function mapSettingKeys(array $wireMap, array $snakeKeys): array
    {
        $camelToSnake = [];

        foreach ($snakeKeys as $snake) {
            $camelToSnake[Str::camel($snake)] = $snake;
        }

        $mapped = [];

        foreach ($wireMap as $key => $value) {
            if (! is_string($key) || ! array_key_exists($key, $camelToSnake)) {
                continue;
            }

            $mapped[$camelToSnake[$key]] = $value;
        }

        return $mapped;
    }

    /**
     * 登録済み camel 別名ではない Wire キーを返す
     *
     * @param  array<string, mixed> $wireMap   Wire の settings マップ.
     * @param  array<int, string>   $snakeKeys 登録済み setting キー（snake）.
     * @return list<string>
     */
    public static function unknownSettingWireKeys(array $wireMap, array $snakeKeys): array
    {
        $camelAliases = [];

        foreach ($snakeKeys as $snake) {
            $camelAliases[Str::camel($snake)] = true;
        }

        $unknown = [];

        foreach (array_keys($wireMap) as $wireKey) {
            if (! is_string($wireKey) || ! array_key_exists($wireKey, $camelAliases)) {
                $unknown[] = (string) $wireKey;
            }
        }

        return $unknown;
    }

    /**
     * ページャを camelCase の配列に変換する
     *
     * @param  AbstractPaginator<int, mixed> $paginator ページャ.
     * @return array<string, mixed>
     */
    public static function paginatorToArray(AbstractPaginator $paginator): array
    {
        $outputPaginator = clone $paginator;
        $outputPaginator->onEachSide(1);

        return self::toCamelKeys($outputPaginator->toArray());
    }

    /**
     * API レスポンス用にデータを camelCase 化して JSON 返却する
     *
     * @param  mixed   $data   レスポンス本体.
     * @param  integer $status HTTP ステータス.
     */
    public static function json(mixed $data, int $status = 200): JsonResponse
    {
        return response()->json(self::encode($data), $status);
    }

    /**
     * ネストされたページャ・配列を再帰的に camelCase 化する
     *
     * @param  mixed $data 変換元.
     */
    public static function encode(mixed $data): mixed
    {
        if ($data instanceof AbstractPaginator) {
            return self::paginatorToArray($data);
        }

        if (! is_array($data)) {
            return $data;
        }

        $encoded = array_map(function ($value) {
            return self::encode($value);
        }, $data);

        return self::toCamelKeys($encoded);
    }
}
