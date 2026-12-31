<?php

declare(strict_types=1);

namespace App\Models;

use App\Casts\TranslatableMapCast;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Concerns\HasTranslatableAttributes;
use App\Models\Concerns\InteractsWithApiWireInput;
use App\Models\Concerns\MapsApiWireInput;
use Database\Factories\PageFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 固定ページ（記事一覧ハブ・通常固定ページ・フォームを page_type で区別）
 *
 * @property ContentStatus $status
 * @property Visibility $visibility
 * @property Carbon|null $published_at
 * @property array<string, string>|null $title
 * @property array<string, string>|null $eyebrow
 * @property array<string, string>|null $lead
 * @property int|null $hero_media_id
 * @property array<string, string>|null $cta_label
 * @property string|null $cta_href
 * @property array<string, string>|null $body
 * @property array<string, string>|null $meta_title
 * @property array<string, string>|null $meta_description
 * @property array<int, array<string, mixed>>|null $form_parts
 * @property array<string, string>|null $success_message
 * @property bool $form_send_confirmation_email
 * @property string|null $form_confirmation_email_field_key
 * @property array<string, string>|null $form_confirmation_email_footer
 * @property int|null $filter_category_id
 * @property int|null $filter_tag_id
 * @property int $articles_per_page
 * @property-read Media|null $heroMedia
 *
 * @method static Builder<static> published()
 */
class Page extends Model implements MapsApiWireInput
{
    /** @use HasFactory<PageFactory> */
    use HasFactory;

    use HasTranslatableAttributes;
    use InteractsWithApiWireInput;

    /** @var list<string> */
    protected static array $apiWireExtra = ['updated_at'];

    /**
     * 新規作成時の属性既定（フォーム確認メールは送信者へ送る）
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'form_send_confirmation_email' => true,
    ];

    /** @var list<string> */
    protected static array $translatableAttributes = [
        'title',
        'eyebrow',
        'lead',
        'cta_label',
        'body',
        'meta_title',
        'meta_description',
        'success_message',
        'form_confirmation_email_footer',
    ];

    protected $fillable = [
        'title',
        'eyebrow',
        'lead',
        'hero_media_id',
        'cta_label',
        'cta_href',
        'slug',
        'body',
        'meta_title',
        'meta_description',
        'form_parts',
        'success_message',
        'form_send_confirmation_email',
        'form_confirmation_email_field_key',
        'form_confirmation_email_footer',
        'page_type',
        'filter_category_id',
        'filter_tag_id',
        'articles_per_page',
        'status',
        'visibility',
        'published_at',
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
            'title' => TranslatableMapCast::class,
            'eyebrow' => TranslatableMapCast::class,
            'lead' => TranslatableMapCast::class,
            'cta_label' => TranslatableMapCast::class,
            'body' => TranslatableMapCast::class,
            'meta_title' => TranslatableMapCast::class,
            'meta_description' => TranslatableMapCast::class,
            'success_message' => TranslatableMapCast::class,
            'form_confirmation_email_footer' => TranslatableMapCast::class,
            'form_parts' => 'array',
            'form_send_confirmation_email' => 'boolean',
            'hero_media_id' => 'integer',
            'articles_per_page' => 'integer',
        ];
    }

    /**
     * 見出し付近のヒーロー画像（任意）
     *
     * @return BelongsTo<Media, $this>
     */
    public function heroMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'hero_media_id');
    }

    /**
     * 公開済み（下書きでなく公開日時が現在以前）のみに絞る
     *
     * @param  Builder<Page> $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('status', ContentStatus::Published->value)
            ->where(function (Builder $q): void {
                $q->whereNull('published_at')->orWhere('published_at', '<=', now());
            });
    }
}
