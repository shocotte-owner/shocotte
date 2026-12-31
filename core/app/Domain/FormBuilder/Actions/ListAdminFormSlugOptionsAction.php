<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Actions;

use App\Domain\Page\Services\PageReadService;
use Illuminate\Support\Collection;

/** フォーム受信フィルタ用のフォーム slug 一覧 */
final readonly class ListAdminFormSlugOptionsAction
{
    /**
     * @param  PageReadService $pageRead ページ検索
     */
    public function __construct(private PageReadService $pageRead) {}

    /**
     * @return Collection<int, array{slug: string, title: string}>
     */
    public function execute(): Collection
    {
        return $this->pageRead->listAdminFormSlugOptions();
    }
}
