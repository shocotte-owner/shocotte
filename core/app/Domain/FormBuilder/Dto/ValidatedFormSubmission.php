<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Dto;

/**
 * 検証済みフォーム送信
 */
final readonly class ValidatedFormSubmission
{
    /**
     * @param  array<string, mixed>  $payload 送信値
     * @param  array<string, string> $labels  表示ラベル
     */
    public function __construct(
        public array $payload,
        public array $labels,
    ) {}
}
