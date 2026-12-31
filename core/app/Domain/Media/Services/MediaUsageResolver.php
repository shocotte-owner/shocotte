<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Media;
use App\Models\Page;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

/**
 * メディア path が公開面の運用 HTML で参照されている箇所を解決する
 *
 * 未参照・今出ていない保存値は配信しない。会員限定はゲストに出さない
 */
final class MediaUsageResolver
{
    /**
     * @param MediaSettingHtmlCollector  $settingHtml         設定・規約版の HTML
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param MediaModuleUsageAppender   $moduleUsage         モジュール参照
     */
    public function __construct(
        private MediaSettingHtmlCollector $settingHtml,
        private TranslatableContentService $translatableContent,
        private MediaModuleUsageAppender $moduleUsage,
    ) {}

    /**
     * メディアパスごとの利用箇所を構築する
     *
     * @param  list<string> $paths ストレージ相対 path
     * @return array<string, list<array{type: string, url: string, label: string}>>
     */
    public function resolve(array $paths): array
    {
        if ($paths === []) {
            return [];
        }

        /** @var array<string, list<array{type: string, url: string, label: string}>> $usedIn */
        $usedIn = array_fill_keys($paths, []);

        $this->appendArticleUsage($usedIn, $paths);
        $this->appendPageUsage($usedIn, $paths);
        $this->appendPageHeroMediaUsage($usedIn, $paths);
        $this->appendSettingHtmlUsage($usedIn, $paths);
        $this->mergeUsageGroups($usedIn, $this->moduleUsage->groupsFor($paths));

        return $usedIn;
    }

    /**
     * 公開済み本文および今の公開面に出ている設定 HTML から参照されている公開範囲一覧
     *
     * @param  string $path ストレージ相対 path
     * @return list<Visibility>
     */
    public function publishedContentVisibilitiesForPath(string $path): array
    {
        if ($path === '') {
            return [];
        }

        /** @var list<Visibility> $visibilities */
        $visibilities = [];

        Article::query()
            ->published()
            ->where(fn (Builder $query) => $this->applyBodyLikeFilter($query, [$path]))
            ->get(['body', 'visibility'])
            ->each(function (Article $article) use ($path, &$visibilities): void {
                if ($this->bodyReferencesPath(
                    $this->translatableContent->concatLocaleValues($article->body),
                    $path,
                )) {
                    $visibilities[] = $article->visibility;
                }
            });

        Page::query()
            ->published()
            ->where(fn (Builder $query) => $this->applyBodyLikeFilter(
                $query,
                [$path],
                ['body', 'success_message', 'form_confirmation_email_footer', 'form_parts'],
            ))
            ->get([
                'body',
                'visibility',
                'success_message',
                'form_confirmation_email_footer',
                'form_parts',
            ])
            ->each(function (Page $page) use ($path, &$visibilities): void {
                if ($this->bodyReferencesPath($this->pageSurfaceHtml($page), $path)) {
                    $visibilities[] = $page->visibility;
                }

                if ($this->bodyReferencesPath(
                    $this->translatableContent->concatLocaleValues($page->form_confirmation_email_footer),
                    $path,
                )) {
                    $visibilities[] = Visibility::Public;
                }
            });

        Page::query()
            ->published()
            ->whereHas('heroMedia', function (Builder $query) use ($path): void {
                $query->where('path', $path);
            })
            ->get(['visibility'])
            ->each(function (Page $page) use (&$visibilities): void {
                $visibilities[] = $page->visibility;
            });

        foreach ($this->settingHtml->references() as $reference) {
            if ($reference->serveAs === null) {
                continue;
            }

            if ($this->bodyReferencesPath($reference->html, $path)) {
                $visibilities[] = $reference->serveAs;
            }
        }

        return $visibilities;
    }

    /**
     * @param  array<string, list<array{type: string, url: string, label: string}>> $usedIn
     * @param  list<string>                                                         $paths
     */
    private function appendArticleUsage(array &$usedIn, array $paths): void
    {
        $articles = Article::query()
            ->where(fn (Builder $query) => $this->applyBodyLikeFilter($query, $paths))
            ->get(['id', 'title', 'body']);
        /** @var array<string, list<array{type: string, url: string, label: string}>> $grouped */
        $grouped = $articles
            ->flatMap(function (Article $article) use ($paths): Collection {
                $body = $this->translatableContent->concatLocaleValues($article->body);

                return collect($paths)
                    ->filter(fn (string $path): bool => $this->bodyReferencesPath($body, $path))
                    ->map(fn (string $path): array => [
                        'path' => $path,
                        'entry' => [
                            'type' => 'article',
                            'url' => '/admin/articles/'.$article->id,
                            'label' => $this->translatableContent->resolvePrimaryString($article->title) ?? '',
                        ],
                    ]);
            })
            ->groupBy('path')
            ->map(function (Collection $items): array {
                /** @var list<array{type: string, url: string, label: string}> $entries */
                $entries = array_values($items->pluck('entry')->all());

                return $entries;
            })
            ->all();

        $this->mergeUsageGroups($usedIn, $grouped);
    }

    /**
     * @param  array<string, list<array{type: string, url: string, label: string}>> $usedIn
     * @param  list<string>                                                         $paths
     */
    private function appendPageUsage(array &$usedIn, array $paths): void
    {
        $pages = Page::query()
            ->where(fn (Builder $query) => $this->applyBodyLikeFilter(
                $query,
                $paths,
                ['body', 'success_message', 'form_confirmation_email_footer', 'form_parts'],
            ))
            ->get([
                'id',
                'title',
                'body',
                'success_message',
                'form_confirmation_email_footer',
                'form_parts',
            ]);
        /** @var array<string, list<array{type: string, url: string, label: string}>> $grouped */
        $grouped = $pages
            ->flatMap(function (Page $page) use ($paths): Collection {
                $body = $this->pageHtmlHaystack($page);

                return collect($paths)
                    ->filter(fn (string $path): bool => $this->bodyReferencesPath($body, $path))
                    ->map(fn (string $path): array => [
                        'path' => $path,
                        'entry' => [
                            'type' => 'page',
                            'url' => '/admin/pages/'.$page->id,
                            'label' => $this->translatableContent->resolvePrimaryString($page->title) ?? '',
                        ],
                    ]);
            })
            ->groupBy('path')
            ->map(function (Collection $items): array {
                /** @var list<array{type: string, url: string, label: string}> $entries */
                $entries = array_values($items->pluck('entry')->all());

                return $entries;
            })
            ->all();

        $this->mergeUsageGroups($usedIn, $grouped);
    }

    /**
     * hero_media_id 経由の参照を usedIn に載せる
     *
     * @param  array<string, list<array{type: string, url: string, label: string}>> $usedIn
     * @param  list<string>                                                         $paths
     */
    private function appendPageHeroMediaUsage(array &$usedIn, array $paths): void
    {
        $mediaByPath = Media::query()
            ->whereIn('path', $paths)
            ->get(['id', 'path'])
            ->keyBy('path');
        if ($mediaByPath->isEmpty()) {
            return;
        }

        $pages = Page::query()
            ->whereIn('hero_media_id', $mediaByPath->pluck('id')->all())
            ->get(['id', 'title', 'hero_media_id']);

        foreach ($pages as $page) {
            $media = $mediaByPath->firstWhere('id', $page->hero_media_id);
            if ($media === null) {
                continue;
            }

            $path = (string) $media->path;
            if (! array_key_exists($path, $usedIn)) {
                continue;
            }

            $usedIn[$path][] = [
                'type' => 'page',
                'url' => '/admin/pages/'.$page->id,
                'label' => $this->translatableContent->resolvePrimaryString($page->title) ?? '',
            ];
        }
    }

    /**
     * 設定 HTML の参照を usedIn に載せる（未表示の保存値も含む）
     *
     * @param  array<string, list<array{type: string, url: string, label: string}>> $usedIn
     * @param  list<string>                                                         $paths
     */
    private function appendSettingHtmlUsage(array &$usedIn, array $paths): void
    {
        $references = $this->settingHtml->references();
        foreach ($paths as $path) {
            $seen = [];
            foreach ($references as $reference) {
                if (! $this->bodyReferencesPath($reference->html, $path)) {
                    continue;
                }

                $dedupeKey = $reference->usedIn['type']."\0".$reference->usedIn['url'];
                if (isset($seen[$dedupeKey])) {
                    continue;
                }

                $seen[$dedupeKey] = true;
                $usedIn[$path][] = $reference->usedIn;
            }
        }
    }

    /**
     * 公開ページ上に出る HTML（確認メール文面は含めない）
     *
     * @param  Page $page 固定ページ / フォーム
     */
    private function pageSurfaceHtml(Page $page): string
    {
        $parts = json_encode(
            $page->form_parts ?? [],
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE,
        );
        if (! is_string($parts)) {
            $parts = '';
        }

        return implode("\n", [
            $this->translatableContent->concatLocaleValues($page->body),
            $this->translatableContent->concatLocaleValues($page->success_message),
            $parts,
        ]);
    }

    /**
     * ページに保存された運用 HTML 全部
     *
     * @param  Page $page 固定ページ / フォーム
     */
    private function pageHtmlHaystack(Page $page): string
    {
        return $this->pageSurfaceHtml($page)."\n"
            .$this->translatableContent->concatLocaleValues($page->form_confirmation_email_footer);
    }

    /**
     * @param  array<string, list<array{type: string, url: string, label: string}>> $usedIn
     * @param  array<string, list<array{type: string, url: string, label: string}>> $groups
     */
    private function mergeUsageGroups(array &$usedIn, array $groups): void
    {
        foreach ($groups as $path => $entries) {
            if (! array_key_exists($path, $usedIn)) {
                continue;
            }

            $usedIn[$path] = [...$usedIn[$path], ...$entries];
        }
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel> $query
     * @param  list<string>    $paths
     * @param  list<string>    $columns LIKE 対象カラム
     */
    private function applyBodyLikeFilter(
        Builder $query,
        array $paths,
        array $columns = ['body'],
    ): void {
        foreach ($paths as $path) {
            foreach ($this->bodySearchNeedles($path) as $searchFragment) {
                if (str_contains($searchFragment, '%')) {
                    continue;
                }

                $escaped = addcslashes($searchFragment, '%_\\');
                foreach ($columns as $column) {
                    $query->orWhere($column, 'like', '%'.$escaped.'%');
                }
            }

            $basename = basename($path);
            if ($basename !== '' && $basename !== $path) {
                $escaped = addcslashes($basename, '%_\\');
                foreach ($columns as $column) {
                    $query->orWhere($column, 'like', '%'.$escaped.'%');
                }
            }
        }
    }

    /**
     * 本文がメディア path を参照しているか（部分一致の誤検知を避ける）
     *
     * @param  string $body HTML 本文
     * @param  string $path メディアの storage path
     */
    private function bodyReferencesPath(string $body, string $path): bool
    {
        if ($path === '') {
            return false;
        }

        $decoded = rawurldecode($body);

        foreach (array_unique([$body, $decoded]) as $haystack) {
            foreach ($this->bodySearchNeedles($path) as $needle) {
                if ($this->haystackContainsNeedleAtBoundary($haystack, $needle)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * SQL 事前絞り込み用の検索文字列
     *
     * @param  string $path メディアの storage path
     * @return list<string>
     */
    private function bodySearchNeedles(string $path): array
    {
        return array_values(array_unique([
            $path,
            '/storage/'.$path,
            rawurlencode($path),
            rawurlencode('/storage/'.$path),
            '/storage/'.str_replace('/', '%2F', $path),
        ]));
    }

    /**
     * needle の直後がパス区切り・引用符など参照の終端かどうか
     *
     * @param  string $haystack 検索対象文字列
     * @param  string $needle   検索する path 断片
     */
    private function haystackContainsNeedleAtBoundary(string $haystack, string $needle): bool
    {
        if ($needle === '') {
            return false;
        }

        $offset = 0;
        $length = strlen($needle);

        while (($pos = strpos($haystack, $needle, $offset)) !== false) {
            $after = $haystack[$pos + $length] ?? '';

            if ($after === '' || in_array($after, ['"', "'", ' ', '>', '<', '?', '#', '&', ')', ',', "\n", "\r", "\t"], true)) {
                return true;
            }

            $offset = $pos + 1;
        }

        return false;
    }
}
