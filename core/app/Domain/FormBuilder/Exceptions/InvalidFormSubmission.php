<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Exceptions;

use RuntimeException;

/**
 * 公開フォーム送信値が定義に適合しない
 */
final class InvalidFormSubmission extends RuntimeException
{
    /**
     * @param  array<string, list<string>> $errors フィールド別エラー
     */
    public function __construct(public readonly array $errors)
    {
        parent::__construct('The form submission is invalid.');
    }
}
