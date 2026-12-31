<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Actions;

use App\Domain\FormBuilder\Dto\PublicFormResult;
use App\Domain\FormBuilder\Services\PublicFormDefinitionService;
use App\Domain\Page\Dto\PublicPageViewer;

/**
 * 公開フォーム定義表示
 */
final readonly class ShowPublicFormAction
{
    /**
     * @param  PublicFormDefinitionService $forms 公開フォーム定義
     */
    public function __construct(private PublicFormDefinitionService $forms) {}

    /**
     * @param  string           $slug   フォームslug
     * @param  PublicPageViewer $viewer 閲覧者
     */
    public function execute(string $slug, PublicPageViewer $viewer): PublicFormResult
    {
        return $this->forms->toResult(
            $this->forms->findVisiblePage($slug, $viewer),
            $viewer->visitorLocale,
        );
    }
}
