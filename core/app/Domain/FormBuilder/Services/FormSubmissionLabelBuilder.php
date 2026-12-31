<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\FormPartDefinition;

/**
 * 送信payload用のfieldKeyとlabelの対応を生成する
 */
final class FormSubmissionLabelBuilder
{
    /**
     * @param  list<FormPartDefinition> $parts     パーツ定義
     * @param  array<string, mixed>     $validated 検証済み送信値
     * @return array<string, string>
     */
    public static function build(array $parts, array $validated): array
    {
        $labels = [];
        foreach ($parts as $part) {
            if (array_key_exists($part->fieldKey, $validated)) {
                $labels[$part->fieldKey] = $part->label;
            }
        }

        return $labels;
    }
}
