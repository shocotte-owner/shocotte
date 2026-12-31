<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Enums;

/**
 * フォームパーツ種別
 */
enum FormPartType: string
{
    case InputText = 'input_text';
    case InputEmail = 'input_email';
    case InputNumber = 'input_number';
    case InputRegex = 'input_regex';
    case Datepicker = 'datepicker';
    case Textarea = 'textarea';
    case Radio = 'radio';
    case Checkbox = 'checkbox';
}
