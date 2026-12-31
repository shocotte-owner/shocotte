<?php

declare(strict_types=1);

namespace App\Models;

use App\Casts\TranslatableMapCast;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Concerns\HasTranslatableAttributes;
use App\Models\Concerns\InteractsWithApiWireInput;
use App\Models\Concerns\MapsApiWireInput;
use Database\Factories\ArticleFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * 記事（コンテンツ）
 *
 * @property ContentStatus $status
 * @property Visibility $visibility
 * @property Carbon|null $published_at
 * @property int|null $sort_order
 * @property array<string, string>|null $title
 * @property array<string, string>|null $body
 * @property array<string, string>|null $excerpt
 * @property array<string, string>|null $meta_title
 * @property array<string, string>|null $meta_description
 *
 * @method static Builder<static> published()
 */
class Article extends Model implements MapsApiWireInput
{
    /** @use HasFactory<ArticleFactory> */
    use HasFactory;

    use HasTranslatableAttributes;
    use InteractsWithApiWireInput;

    /** @var list<string> */
    protected static array $apiWireExcept = ['author_id'];

    /** @var list<string> */
    protected static array $apiWireExtra = ['category_ids', 'tag_ids', 'updated_at'];

    /** @var list<string> */
    protected static array $translatableAttributes = [
        'title',
        'body',
        'excerpt',
        'meta_title',
        'meta_description',
    ];

    protected $fillable = [
        'title',
        'slug',
        'body',
        'excerpt',
        'meta_title',
        'meta_description',
        'status',
        'visibility',
        'published_at',
        'author_id',
    ];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ContentStatus::class,
            'visibility' => Visibility::class,
            'published_at' => 'datetime',
            'sort_order' => 'integer',
            'title' => TranslatableMapCast::class,
            'body' => TranslatableMapCast::class,
            'excerpt' => TranslatableMapCast::class,
            'meta_title' => TranslatableMapCast::class,
            'meta_description' => TranslatableMapCast::class,
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /** @return BelongsToMany<Category, $this> */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class);
    }

    /** @return BelongsToMany<Tag, $this> */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    /**
     * 公開済み（下書きでなく公開日時が現在以前）のみに絞る
     *
     * @param Builder<Article> $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('status', ContentStatus::Published->value)
            ->where(function (Builder $q): void {
                $q->whereNull('published_at')->orWhere('published_at', '<=', now());
            });
    }
}
