<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\Taxonomy\Dto\AdminTaxonomyIndexResult;
use App\Domain\Taxonomy\Services\TaxonomyReadService;

/** 管理画面タクソノミ一覧（カテゴリ + タグ） */
final readonly class ListAdminTaxonomyAction
{
    /**
     * @param  TaxonomyReadService $taxonomyRead タクソノミ検索
     */
    public function __construct(private TaxonomyReadService $taxonomyRead) {}

    /**
     * カテゴリとタグを名前順で返す
     */
    public function execute(): AdminTaxonomyIndexResult
    {
        return $this->taxonomyRead->listAdminIndex();
    }
}
