<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\SubmitPublicFormInput;
use App\Domain\Page\Dto\PublicPageViewer;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * 公開フォーム送信の検証・保存・通知境界
 */
final readonly class PublicFormSubmissionService
{
    /**
     * @param PublicFormDefinitionService       $forms          フォーム定義
     * @param FormSubmissionValidationService   $validation     動的検証
     * @param FormSubmissionWriteService        $write          受信保存
     * @param FormSubmissionNotificationService $notification   確認メール
     * @param FormSuccessMessage                $successMessage 完了メッセージ
     */
    public function __construct(
        private PublicFormDefinitionService $forms,
        private FormSubmissionValidationService $validation,
        private FormSubmissionWriteService $write,
        private FormSubmissionNotificationService $notification,
        private FormSuccessMessage $successMessage,
    ) {}

    /**
     * @param SubmitPublicFormInput $input 送信入力
     *
     * @throws Throwable 保存または確認メール送信に失敗した場合.
     */
    public function submit(SubmitPublicFormInput $input): string
    {
        $visitorLocale = $input->viewer->visitorLocale;
        $form = $this->forms->findVisiblePage(
            $input->slug,
            new PublicPageViewer(
                $input->viewer->authenticated,
                $visitorLocale,
            ),
        );
        $submission = $this->validation->validate($form, $input->payload, $visitorLocale);

        DB::transaction(function () use ($form, $submission): void {
            $this->write->create(
                $form->slug,
                $submission->payload,
                $submission->labels,
            );
        });

        $this->notification->sendIfApplicable(
            $form,
            $submission->payload,
            $submission->labels,
            $visitorLocale,
        );

        return $this->successMessage->forPage($form, $visitorLocale);
    }
}
