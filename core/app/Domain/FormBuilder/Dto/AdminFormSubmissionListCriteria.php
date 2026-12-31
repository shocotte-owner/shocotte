<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Dto;

/**
 * 管理フォーム受信一覧の検索・並び順
 */
final readonly class AdminFormSubmissionListCriteria
{
    /**
     * @param  string|null $formSlug フォームslug
     * @param  string|null $sort     並び替え列
     * @param  string|null $dir      並び替え方向
     */
    public function __construct(
        public ?string $formSlug,
        public ?string $sort,
        public ?string $dir,
    ) {}
}
