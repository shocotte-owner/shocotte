<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * オプションモジュールのインストール・有効状態
 */
class Module extends Model
{
    protected $primaryKey = 'key';

    protected $keyType = 'string';

    public $incrementing = false;

    /** @var list<string> */
    protected $fillable = [
        'key',
        'bundled',
        'installed',
        'enabled',
        'archive_path',
        'version',
    ];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'bundled' => 'boolean',
            'installed' => 'boolean',
            'enabled' => 'boolean',
        ];
    }
}
