<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Models\FormSubmission;

/**
 * フォーム受信の永続化
 */
final class FormSubmissionWriteService
{
    /**
     * 公開フォーム送信を保存する
     *
     * @param  string                $formSlug フォームslug
     * @param  array<string, mixed>  $payload  検証済み送信値
     * @param  array<string, string> $labels   表示ラベル
     */
    public function create(
        string $formSlug,
        array $payload,
        array $labels,
    ): FormSubmission {
        return FormSubmission::query()->create([
            'form_slug' => $formSlug,
            'payload' => $payload,
            'labels' => $labels !== [] ? $labels : null,
        ]);
    }

    /**
     * 未読受信を既読化する
     *
     * @param  FormSubmission $submission 対象受信
     */
    public function markViewed(FormSubmission $submission): FormSubmission
    {
        if ($submission->viewed_at === null) {
            $submission->update(['viewed_at' => now()]);
        }

        return $submission;
    }
}
