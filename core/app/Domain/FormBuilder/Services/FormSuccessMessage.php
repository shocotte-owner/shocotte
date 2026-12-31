<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Page;

/**
 * フォーム送信完了メッセージ
 */
final readonly class FormSuccessMessage
{
    private const string DEFAULT_KEY = 'public.errors.form_success_default';

    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * ページ設定または既定の完了文を返す
     *
     * @param  Page   $page          フォーム固定ページ
     * @param  string $visitorLocale 訪問者 locale
     */
    public function forPage(Page $page, string $visitorLocale): string
    {
        $message = trim(
            (string) ($this->translatableContent->resolveString(
                $page->success_message,
                $visitorLocale,
            ) ?? ''),
        );

        return $message !== '' ? $message : (string) __(self::DEFAULT_KEY);
    }
}
