<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\PublicSite\Dto\PublicPageData;
use App\Models\Page;
use Illuminate\Http\Request;

/** @mixin Page */
class PublicPageResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト.
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof PublicPageData) {
            return [
                'title' => $this->resource->title,
                'slug' => $this->resource->slug,
                'eyebrow' => $this->resource->extras->eyebrow,
                'lead' => $this->resource->extras->lead,
                'hero_media_url' => $this->resource->extras->heroMediaUrl,
                'cta_label' => $this->resource->extras->ctaLabel,
                'cta_href' => $this->resource->extras->ctaHref,
                'body' => $this->resource->body,
                'meta_title' => $this->resource->metaTitle,
                'meta_description' => $this->resource->metaDescription,
                'visibility' => $this->resource->visibility,
                'published_at' => $this->resource->publishedAt,
            ];
        }

        return [
            'title' => $this->resolvedTranslatableString($this->title, $request),
            'slug' => $this->slug,
            'eyebrow' => $this->resolvedTranslatableString($this->eyebrow, $request),
            'lead' => $this->resolvedTranslatableString($this->lead, $request),
            'hero_media_url' => $this->heroMedia?->path !== null && $this->heroMedia->path !== ''
                ? '/storage/'.$this->heroMedia->path
                : null,
            'cta_label' => $this->resolvedTranslatableString($this->cta_label, $request),
            'cta_href' => $this->cta_href,
            'body' => $this->resolvedTranslatableString($this->body, $request),
            'meta_title' => $this->resolvedTranslatableString($this->meta_title, $request),
            'meta_description' => $this->resolvedTranslatableString($this->meta_description, $request),
            'visibility' => $this->visibility->value,
            'published_at' => $this->published_at?->toIso8601String(),
        ];
    }
}
