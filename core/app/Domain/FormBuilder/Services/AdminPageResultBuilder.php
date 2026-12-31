<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\Page\Dto\AdminPageResult;
use App\Models\Page;

/**
 * 管理固定ページのフォーム状態を出力Resultへ組み立てる
 */
final class AdminPageResultBuilder
{
    /**
     * @param FormPartsWireService $formPartsWire Form_parts Wire 変換
     */
    public function __construct(
        private FormPartsWireService $formPartsWire,
    ) {}

    /**
     * 取得済み属性だけを使って管理固定ページResultを返す
     *
     * @param  Page $page 対象ページ
     */
    public function build(Page $page): AdminPageResult
    {
        $page->loadMissing('heroMedia');
        $hasFormParts = array_key_exists('form_parts', $page->getAttributes());

        return new AdminPageResult(
            page: $page,
            hasFormParts: $hasFormParts,
            formParts: $hasFormParts
                ? $this->formPartsWire->formatStoredForAdminWire($page->form_parts)
                : null,
        );
    }
}
