<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

use App\Domain\FormBuilder\Dto\PublicFormResult;
use App\Domain\PublicSite\Enums\PublicContentKind;

/**
 * slug 解決結果（内部ドメイン用。API 出力は Resource 経由）
 */
final readonly class ResolvedPublicContent
{
    /**
     * @param  PublicContentKind       $kind          解決種別.
     * @param  PublicPageData|null     $page          対象固定ページ.
     * @param  ArticlesHubContent|null $articlesHub   記事一覧ハブの解決済み内容.
     * @param  string|null             $canonicalPath 正規 URL パス.
     * @param  PublicFormResult|null   $form          公開フォーム定義.
     */
    public function __construct(
        public PublicContentKind $kind,
        public ?PublicPageData $page = null,
        public ?ArticlesHubContent $articlesHub = null,
        public ?string $canonicalPath = null,
        public ?PublicFormResult $form = null,
    ) {}
}
