<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Support\ApiCase;
use App\Support\TranslatableAttributeWire;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Wire 出力を camelCase に変換する JsonResource 基底
 */
abstract class CamelCaseJsonResource extends JsonResource
{
    /**
     * @param  Request|null $request HTTP リクエスト.
     * @return array<string, mixed>
     */
    public function resolve(mixed $request = null): array
    {
        /** @var array<string, mixed> $data */
        $data = parent::resolve($request);

        return ApiCase::toCamelKeys($data);
    }

    /**
     * 管理 Wire 向けに translatable 値を整形する
     *
     * @param array<string, string>|null $stored
     * @return string|array<string, string>|null
     */
    protected function translatableWireValue(?array $stored): string|array|null
    {
        return TranslatableAttributeWire::formatForAdmin($stored);
    }

    /**
     * 管理一覧・ラベル向けに translatable 値を主言語 1 文字列へ解決する
     *
     * @param array<string, string>|null $stored
     */
    protected function translatablePrimaryString(?array $stored): ?string
    {
        return TranslatableAttributeWire::resolvePrimaryForAdmin($stored);
    }

    /**
     * 管理一覧のタクソノミー表示向けに Admin locale の 1 文字列へ解決する
     *
     * @param array<string, string>|null $stored
     */
    protected function translatableAdminLocaleString(?array $stored): ?string
    {
        return TranslatableAttributeWire::resolveForAdminLocale($stored);
    }

    /**
     * 訪問者 locale で translatable 値を 1 文字列に解決する
     *
     * @param array<string, string>|null $stored  保存済み locale マップ
     * @param Request                    $request HTTP リクエスト
     */
    protected function resolvedTranslatableString(?array $stored, Request $request): ?string
    {
        return TranslatableAttributeWire::resolveForRequest($stored, $request);
    }
}
