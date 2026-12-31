<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Page\Dto\AdminPageResult;
use App\Support\ContentOptimisticLock;
use Illuminate\Http\Request;

/**
 * 管理: 固定ページの出力（一覧・詳細・作成/更新の共通）
 *
 * 一覧はResultが未取得属性を省略し、詳細はフルモデル由来の属性を含む
 *
 * @mixin AdminPageResult
 */
class AdminPageResource extends CamelCaseJsonResource
{
    /**
     * 固定ページ 1 件を整形する（一覧・詳細・作成/更新で共通）。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $page = $this->resource->page;

        $isListRow = ! array_key_exists('body', $page->getAttributes());

        return [
            'id' => $page->id,
            'title' => $isListRow
                ? $this->translatablePrimaryString($page->title)
                : $this->translatableWireValue($page->title),
            'slug' => $page->slug,
            'page_type' => $page->page_type,
            'filter_category_id' => $this->when(
                array_key_exists('filter_category_id', $page->getAttributes()),
                $page->filter_category_id,
            ),
            'filter_tag_id' => $this->when(
                array_key_exists('filter_tag_id', $page->getAttributes()),
                $page->filter_tag_id,
            ),
            'articles_per_page' => $this->when(
                array_key_exists('articles_per_page', $page->getAttributes()),
                $page->articles_per_page,
            ),
            'status' => $page->status?->value,
            'visibility' => $page->visibility?->value,
            'published_at' => $page->published_at?->toIso8601String(),
            'updated_at' => ContentOptimisticLock::toWire($page->updated_at),
            'eyebrow' => $this->when(
                array_key_exists('eyebrow', $page->getAttributes()),
                $this->translatableWireValue($page->eyebrow),
            ),
            'lead' => $this->when(
                array_key_exists('lead', $page->getAttributes()),
                $this->translatableWireValue($page->lead),
            ),
            'hero_media_id' => $this->when(
                array_key_exists('hero_media_id', $page->getAttributes()),
                $page->hero_media_id,
            ),
            'hero_media_path' => $this->when(
                array_key_exists('hero_media_id', $page->getAttributes()),
                $page->heroMedia?->path,
            ),
            'cta_label' => $this->when(
                array_key_exists('cta_label', $page->getAttributes()),
                $this->translatableWireValue($page->cta_label),
            ),
            'cta_href' => $this->when(
                array_key_exists('cta_href', $page->getAttributes()),
                $page->cta_href,
            ),
            'body' => $this->when(
                array_key_exists('body', $page->getAttributes()),
                $this->translatableWireValue($page->body),
            ),
            'meta_title' => $this->when(
                array_key_exists('meta_title', $page->getAttributes()),
                $this->translatableWireValue($page->meta_title),
            ),
            'meta_description' => $this->when(
                array_key_exists('meta_description', $page->getAttributes()),
                $this->translatableWireValue($page->meta_description),
            ),
            'form_parts' => $this->when(
                $this->resource->hasFormParts,
                $this->resource->formParts,
            ),
            'success_message' => $this->when(
                array_key_exists('success_message', $page->getAttributes()),
                $this->translatableWireValue($page->success_message),
            ),
            'form_send_confirmation_email' => $this->when(
                array_key_exists('form_send_confirmation_email', $page->getAttributes()),
                $page->form_send_confirmation_email,
            ),
            'form_confirmation_email_field_key' => $this->when(
                array_key_exists('form_confirmation_email_field_key', $page->getAttributes()),
                $page->form_confirmation_email_field_key,
            ),
            'form_confirmation_email_footer' => $this->when(
                array_key_exists('form_confirmation_email_footer', $page->getAttributes()),
                $this->translatableWireValue($page->form_confirmation_email_footer),
            ),
        ];
    }
}
