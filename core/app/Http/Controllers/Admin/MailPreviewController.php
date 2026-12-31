<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Mail\Actions\PreviewEmailVerificationMailAction;
use App\Domain\Mail\Actions\PreviewFormConfirmationMailAction;
use App\Domain\Mail\Actions\PreviewPasswordResetMailAction;
use App\Domain\Mail\Actions\PreviewWithdrawalMailAction;
use App\Domain\Mail\Dto\MailPreviewInput;
use App\Http\Requests\MailPreviewRequest;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;

/**
 * 管理: トランザクションメール HTML プレビュー
 */
readonly class MailPreviewController
{
    /**
     * @param PreviewPasswordResetMailAction     $previewPasswordReset     パスワード再設定
     * @param PreviewFormConfirmationMailAction  $previewFormConfirmation  フォーム確認
     * @param PreviewEmailVerificationMailAction $previewEmailVerification メール確認
     * @param PreviewWithdrawalMailAction        $previewWithdrawal        退会完了
     */
    public function __construct(
        private PreviewPasswordResetMailAction $previewPasswordReset,
        private PreviewFormConfirmationMailAction $previewFormConfirmation,
        private PreviewEmailVerificationMailAction $previewEmailVerification,
        private PreviewWithdrawalMailAction $previewWithdrawal,
    ) {}

    /**
     * パスワード再設定メールのプレビュー
     *
     * @param  MailPreviewRequest $request HTTP リクエスト
     */
    public function passwordReset(MailPreviewRequest $request): JsonResponse
    {
        return ApiCase::json([
            'html' => $this->previewPasswordReset->execute(self::input($request)),
        ]);
    }

    /**
     * フォーム確認メールのプレビュー
     *
     * @param  MailPreviewRequest $request HTTP リクエスト
     */
    public function formConfirmation(MailPreviewRequest $request): JsonResponse
    {
        return ApiCase::json([
            'html' => $this->previewFormConfirmation->execute(self::input($request)),
        ]);
    }

    /**
     * メールアドレス確認メールのプレビュー
     *
     * @param  MailPreviewRequest $request HTTP リクエスト
     */
    public function emailVerification(MailPreviewRequest $request): JsonResponse
    {
        return ApiCase::json([
            'html' => $this->previewEmailVerification->execute(self::input($request)),
        ]);
    }

    /**
     * 会員退会完了メールのプレビュー
     *
     * @param  MailPreviewRequest $request HTTP リクエスト
     */
    public function withdrawal(MailPreviewRequest $request): JsonResponse
    {
        return ApiCase::json([
            'html' => $this->previewWithdrawal->execute(self::input($request)),
        ]);
    }

    /**
     * @param MailPreviewRequest $request HTTPリクエスト
     */
    private static function input(MailPreviewRequest $request): MailPreviewInput
    {
        $data = $request->validated();
        /** @var array<string, string|null> $settings */
        $settings = $data['settings'] ?? [];

        return new MailPreviewInput(
            settings: $settings,
            formTitle: isset($data['formTitle']) ? (string) $data['formTitle'] : null,
            pageFooter: isset($data['pageFooter']) ? (string) $data['pageFooter'] : null,
            previewLocale: isset($data['previewLocale']) ? (string) $data['previewLocale'] : null,
        );
    }
}
