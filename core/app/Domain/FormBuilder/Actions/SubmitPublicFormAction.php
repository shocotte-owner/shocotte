<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Actions;

use App\Domain\FormBuilder\Dto\SubmitPublicFormInput;
use App\Domain\FormBuilder\Services\PublicFormSubmissionService;
use Throwable;

/**
 * 公開フォーム送信
 */
final readonly class SubmitPublicFormAction
{
    /**
     * @param PublicFormSubmissionService $service 公開フォーム送信
     */
    public function __construct(private PublicFormSubmissionService $service) {}

    /**
     * 送信値を検証・保存し、コミット後に確認メールを送る
     *
     * @param SubmitPublicFormInput $input 送信入力
     *
     * @throws Throwable 保存または確認メール送信に失敗した場合.
     */
    public function execute(SubmitPublicFormInput $input): string
    {
        return $this->service->submit($input);
    }
}
