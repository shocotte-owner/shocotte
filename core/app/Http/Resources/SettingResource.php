<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Setting\Dto\AdminSettingData;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * サイト設定（key-value）の出力。key は Wire 用 camel（DB の Setting.key は Resource で変換）
 *
 * @mixin AdminSettingData
 */
class SettingResource extends CamelCaseJsonResource
{
    /**
     * サイト設定 1 件（key-value）を整形する。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     key: string,
     *     value: string|null,
     *     public_visible: bool,
     *     type: string,
     *     options: list<string>|null,
     *     help_key: string|null,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'key' => Str::camel($this->key),
            'value' => $this->value,
            'public_visible' => $this->publicVisible,
            'type' => $this->type,
            'options' => $this->options,
            'help_key' => $this->helpKey,
        ];
    }
}
