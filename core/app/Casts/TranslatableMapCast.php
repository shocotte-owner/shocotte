<?php

declare(strict_types=1);

namespace App\Casts;

use App\Support\PublicLocale;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use JsonException;

/**
 * translatable 列の locale マップ cast（string 入力は基本言語へ正規化）
 *
 * @implements CastsAttributes<array<string, string>|null, array<string, string>|string|null>
 */
final class TranslatableMapCast implements CastsAttributes
{
    /**
     * DB 値を locale マップへ変換する
     *
     * @param Model                $model      対象モデル
     * @param string               $key        属性名
     * @param mixed                $value      DB 値
     * @param array<string, mixed> $attributes モデル属性
     * @return array<string, string>|null
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?array
    {
        if ($value === null) {
            return null;
        }

        if (is_array($value)) {
            /** @var array<string, string> $value */
            return $value;
        }

        $decoded = json_decode((string) $value, true);
        if (! is_array($decoded)) {
            return null;
        }

        /** @var array<string, string> $decoded */
        return $decoded;
    }

    /**
     * locale マップまたは string を DB 保存形へ変換する
     *
     * @param Model                $model      対象モデル
     * @param string               $key        属性名
     * @param mixed                $value      入力値
     * @param array<string, mixed> $attributes モデル属性
     *
     * @throws JsonException JSON エンコードに失敗した場合
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            $value = [PublicLocale::fallback() => $value];
        }

        if (! is_array($value)) {
            return null;
        }

        /** @var array<string, string> $value */
        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }
}
