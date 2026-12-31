<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Actions;

use App\Domain\FormBuilder\Services\FormSubmissionWriteService;
use App\Models\FormSubmission;

/** フォーム受信を既読化 */
final readonly class MarkFormSubmissionViewedAction
{
    /**
     * @param  FormSubmissionWriteService $write 受信書き込み
     */
    public function __construct(private FormSubmissionWriteService $write) {}

    /** 未読の受信を既読化
     *
     * @param  FormSubmission $submission 対象受信
     */
    public function execute(FormSubmission $submission): FormSubmission
    {
        return $this->write->markViewed($submission);
    }
}
