<?php

declare(strict_types=1);

namespace App\Http\Resources\Fixtures;

use App\Domain\Article\Actions\PaginatePublicArticlesAction;
use App\Domain\Article\Dto\PublicArticleViewer;
use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Models\Article;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;

/**
 * 検出対象の Resource fixture
 *
 * App\Http\Resources 配下として PHPStan / PHPCS に掛けるため、意図的に Tests\ と名前空間がずれる。
 * composer autoload-dev の exclude-from-classmap で PSR-4 厳格検査から外す。
 */
final class ForbiddenResource
{
    /**
     * @param LengthAwarePaginator<int, Article> $paginator ページャ.
     */
    public function format(
        PaginatePublicArticlesAction $action,
        ArticleReadService $service,
        MemberSiteFlags $policy,
        LengthAwarePaginator $paginator,
        Request $request,
    ): void {
        $action->execute(new PublicArticleViewer(authenticated: false));
        $paginator->through(static fn (Article $article): Article => $article);
        $request->merge(['page' => 2]);
        Article::query();
        Storage::get('article.json');
    }
}
