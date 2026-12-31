<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\FormPartDefinition;
use App\Domain\FormBuilder\Enums\FormPartType;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;
use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Mail\FormSubmissionConfirmationMail;
use App\Models\Page;
use App\Support\FormatMailDate;
use Illuminate\Support\Facades\Mail;

/**
 * フォーム送信成功後の確認メール
 */
final class FormSubmissionNotificationService
{
    /**
     * @param TransactionalMailTemplateResolver $templates           文面リゾルバ
     * @param TranslatableContentService        $translatableContent Translatable 解決
     * @param TranslatableOptionsService        $optionsTranslatable 選択肢 Translatable 解決
     */
    public function __construct(
        private TransactionalMailTemplateResolver $templates,
        private TranslatableContentService $translatableContent,
        private TranslatableOptionsService $optionsTranslatable,
    ) {}

    /**
     * 設定が有効な場合に確認メールを送る
     *
     * @param  Page                  $page          フォーム固定ページ
     * @param  array<string, mixed>  $validated     検証済み送信値
     * @param  array<string, string> $labels        表示ラベル
     * @param  string                $visitorLocale 訪問者 locale
     */
    public function sendIfApplicable(
        Page $page,
        array $validated,
        array $labels,
        string $visitorLocale,
    ): void {
        if (! $page->form_send_confirmation_email) {
            return;
        }

        $fieldKey = trim((string) ($page->form_confirmation_email_field_key ?? ''));
        if ($fieldKey === '') {
            return;
        }

        $parts = FormPartsNormalizer::normalize(
            $page->form_parts,
            $visitorLocale,
            $this->translatableContent,
            $this->optionsTranslatable,
        );
        $email = self::resolveRecipientEmail($parts, $fieldKey, $validated);
        if ($email === null) {
            return;
        }

        $footer = $this->translatableContent->resolveString(
            $page->form_confirmation_email_footer,
            $visitorLocale,
        ) ?? '';

        $resolved = $this->templates->formConfirmation(
            $this->translatableContent->resolveString($page->title, $visitorLocale) ?? '',
            self::buildMailRows($parts, $validated, $labels, $visitorLocale),
            $visitorLocale,
            $footer,
        );

        Mail::to($email)->send(new FormSubmissionConfirmationMail($resolved));
    }

    /**
     * @param  list<FormPartDefinition> $parts     パーツ定義
     * @param  string                   $fieldKey  メール項目キー
     * @param  array<string, mixed>     $validated 検証済み送信値
     */
    private static function resolveRecipientEmail(
        array $parts,
        string $fieldKey,
        array $validated,
    ): ?string {
        $hasEmailPart = false;
        foreach ($parts as $part) {
            if ($part->fieldKey === $fieldKey && $part->partType === FormPartType::InputEmail) {
                $hasEmailPart = true;
                break;
            }
        }

        if (! $hasEmailPart) {
            return null;
        }

        $raw = $validated[$fieldKey] ?? null;
        if (! is_string($raw)) {
            return null;
        }

        $email = trim($raw);

        return ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) !== false)
            ? $email
            : null;
    }

    /**
     * @param  list<FormPartDefinition> $parts      パーツ定義
     * @param  array<string, mixed>     $validated  検証済み送信値
     * @param  array<string, string>    $labels     表示ラベル
     * @param  string                   $mailLocale 文面 locale
     * @return list<array{label: string, value: string}>
     */
    private static function buildMailRows(
        array $parts,
        array $validated,
        array $labels,
        string $mailLocale,
    ): array {
        $rows = [];
        foreach ($parts as $part) {
            if (! array_key_exists($part->fieldKey, $validated)) {
                continue;
            }

            $display = match ($part->partType) {
                FormPartType::Datepicker => self::formatDatepickerSubmittedValue(
                    $validated[$part->fieldKey],
                    $mailLocale,
                ),
                default => self::formatSubmittedValue($validated[$part->fieldKey]),
            };
            if ($display !== '') {
                $rows[] = [
                    'label' => $labels[$part->fieldKey] ?? $part->label,
                    'value' => $display,
                ];
            }
        }

        return $rows;
    }

    /**
     * datepicker 回答を mailLocale の日付表記にする
     *
     * @param  mixed  $value      送信値
     * @param  string $mailLocale 文面 locale
     */
    private static function formatDatepickerSubmittedValue(
        mixed $value,
        string $mailLocale,
    ): string {
        if (! is_string($value)) {
            return self::formatSubmittedValue($value);
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return '';
        }

        return FormatMailDate::fromYmd($trimmed, $mailLocale);
    }

    /**
     * 送信値をメール表示文字列へ変換する
     *
     * @param  mixed $value 送信値
     */
    private static function formatSubmittedValue(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_array($value)) {
            $parts = [];
            foreach ($value as $item) {
                if (is_scalar($item)) {
                    $parts[] = trim((string) $item);
                }
            }

            return implode(', ', array_filter(
                $parts,
                static fn (string $part): bool => $part !== '',
            ));
        }

        return trim((string) $value);
    }
}
