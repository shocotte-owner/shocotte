<?php

declare(strict_types=1);

namespace App\Domain\Dashboard\Actions;

use App\Contracts\AuthorizationGate;
use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Dashboard\Dto\AdminDashboardResult;
use App\Domain\FormBuilder\Services\FormSubmissionReadService;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Page\Services\PageReadService;
use App\Domain\User\Services\UserReadService;
use App\Enums\Ability;
use App\Models\Article;
use App\Models\Page;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/** 管理ダッシュボード集計 */
final readonly class LoadAdminDashboardAction
{
    /**
     * @param  AuthorizationGate          $gate                認可ゲート
     * @param  ArticleReadService         $articleRead         記事検索
     * @param  PageReadService            $pageRead            ページ検索
     * @param  UserReadService            $userRead            ユーザー検索
     * @param FormSubmissionReadService  $formSubmission      フォーム受信検索
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private AuthorizationGate $gate,
        private ArticleReadService $articleRead,
        private PageReadService $pageRead,
        private UserReadService $userRead,
        private FormSubmissionReadService $formSubmission,
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * @param  User|null $user 操作者（未ログインは null）
     */
    public function execute(?User $user): AdminDashboardResult
    {
        return new AdminDashboardResult(
            recentContent: $this->recentContent($user),
            memberCount: $this->gate->can($user, Ability::UsersManage->value)
                ? $this->userRead->countActiveCustomers()
                : null,
            unreadSubmissions: $this->gate->can($user, Ability::InboxView->value)
                ? $this->formSubmission->countUnread()
                : null,
        );
    }

    /**
     * @param  User|null $user 操作者
     * @return Collection<int, array{id: int, title: string, slug: string, updated_at: Carbon|null, type: string}>
     */
    private function recentContent(?User $user): Collection
    {
        $includeArticles = $this->gate->can($user, Ability::ArticlesManage->value);
        $includePages = $this->gate->can($user, Ability::PagesManage->value);

        if (! $includeArticles && ! $includePages) {
            return collect();
        }

        $articles = $includeArticles
            ? $this->articleRead->listRecent(5)
                ->map(fn (Article $a): array => [
                    'id' => $a->id,
                    'title' => $this->translatableContent->resolvePrimaryString($a->title) ?? '',
                    'slug' => $a->slug,
                    'updated_at' => $a->updated_at,
                    'type' => 'article',
                ])
            : collect();

        $pages = $includePages
            ? $this->pageRead->listRecent(5)
                ->map(fn (Page $p): array => [
                    'id' => $p->id,
                    'title' => $this->translatableContent->resolvePrimaryString($p->title) ?? '',
                    'slug' => $p->slug,
                    'updated_at' => $p->updated_at,
                    'type' => 'page',
                ])
            : collect();

        return $articles
            ->merge($pages)
            ->sortByDesc('updated_at')
            ->take(5)
            ->values();
    }
}
