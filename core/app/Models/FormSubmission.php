<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\FormSubmissionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * 公開フォームからの送信
 *
 * payload は array キャストのため、larastan にも配列だと伝えるべく明示する。
 *
 * @property array<array-key, mixed> $payload
 * @property array<string, string>|null $labels
 */
class FormSubmission extends Model
{
    /** @use HasFactory<FormSubmissionFactory> */
    use HasFactory;

    protected $fillable = [
        'form_slug',
        'payload',
        'labels',
        'viewed_at',
    ];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'labels' => 'array',
            'viewed_at' => 'datetime',
        ];
    }
}
