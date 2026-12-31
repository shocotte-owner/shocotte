<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\FormPartDefinition;
use App\Domain\FormBuilder\Enums\FormPartType;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;

/**
 * フォームパーツ定義からLaravel validation rulesを生成する
 */
final class FormValidationRuleBuilder
{
    /**
     * @param  list<FormPartDefinition> $parts パーツ定義
     * @return array<string, list<string|In>>
     */
    public static function build(array $parts): array
    {
        $rules = [];
        foreach ($parts as $part) {
            $rules[$part->fieldKey] = self::rulesForPart($part);
        }

        return $rules;
    }

    /**
     * @param  FormPartDefinition $part パーツ定義
     * @return list<string|In>
     */
    private static function rulesForPart(FormPartDefinition $part): array
    {
        $prefix = $part->required ? ['required'] : ['nullable'];

        return match ($part->partType) {
            FormPartType::InputEmail => [...$prefix, 'string', 'email', 'max:255'],
            FormPartType::Textarea => [...$prefix, 'string', 'max:10000'],
            FormPartType::InputNumber => [...$prefix, 'numeric'],
            FormPartType::InputRegex => [
                ...$prefix,
                'string',
                'max:1000',
                ...self::regexRule($part->validationRegex),
            ],
            FormPartType::Radio => [
                ...$prefix,
                'string',
                Rule::in($part->options ?? []),
            ],
            FormPartType::Checkbox => [...$prefix, 'string', 'max:1000'],
            FormPartType::Datepicker => [...$prefix, 'string', 'max:1000'],
            FormPartType::InputText => [...$prefix, 'string', 'max:1000'],
        };
    }

    /**
     * @param  string|null $pattern 正規表現
     * @return list<string>
     */
    private static function regexRule(?string $pattern): array
    {
        if ($pattern === null || $pattern === '') {
            return [];
        }

        return ['regex:/'.str_replace('/', '\\/', $pattern).'/'];
    }
}
