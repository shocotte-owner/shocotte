<?php

declare(strict_types=1);

namespace App\Models;

use App\Casts\TranslatableMapCast;
use App\Models\Concerns\HasTranslatableAttributes;
use App\Models\Concerns\InteractsWithApiWireInput;
use App\Models\Concerns\MapsApiWireInput;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * 記事カテゴリ
 *
 * @property array<string, string>|null $name
 */
class Category extends Model implements MapsApiWireInput
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    use HasTranslatableAttributes;
    use InteractsWithApiWireInput;

    /** @var list<string> */
    protected static array $translatableAttributes = ['name'];

    protected $fillable = ['name', 'slug'];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'name' => TranslatableMapCast::class,
        ];
    }
}
