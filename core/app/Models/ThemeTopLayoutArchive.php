<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * テーマ slug ごとの TOP レイアウト退避
 *
 * @property array<string, mixed> $payload
 */
class ThemeTopLayoutArchive extends Model
{
    protected $fillable = [
        'theme_slug',
        'payload',
    ];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'payload' => 'array',
        ];
    }
}
