<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Services\PageReadService;
use App\Models\Page;

/**
 * 管理画面固定ページ詳細
 */
final readonly class LoadAdminPageAction
{
    /**
     * @param  PageReadService $pageRead ページ検索
     */
    public function __construct(private PageReadService $pageRead) {}

    /**
     * @param  Page $page 対象ページ
     */
    public function execute(Page $page): AdminPageResult
    {
        return $this->pageRead->loadAdminDetail($page);
    }
}
