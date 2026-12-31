<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Dto;

use App\Domain\PublicSite\Dto\PublicSiteViewer;

/**
 * 公開フォーム送信入力
 */
final readonly class SubmitPublicFormInput
{
    /**
     * @param string               $slug    フォームslug
     * @param PublicSiteViewer     $viewer  閲覧者
     * @param array<string, mixed> $payload HTTP送信値
     */
    public function __construct(
        public string $slug,
        public PublicSiteViewer $viewer,
        public array $payload,
    ) {}
}
