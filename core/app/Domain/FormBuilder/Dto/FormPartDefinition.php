<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Dto;

use App\Domain\FormBuilder\Enums\FormPartType;

/**
 * フォームパーツ1件の定義
 */
final readonly class FormPartDefinition
{
    /**
     * @param  string            $fieldKey        フィールドキー
     * @param  FormPartType      $partType        パーツ種別
     * @param  string            $label           表示ラベル
     * @param  boolean           $required        必須か
     * @param  list<string>|null $options         選択肢
     * @param  string|null       $validationRegex 正規表現
     * @param  boolean           $birthdate       生年月日か
     */
    public function __construct(
        public string $fieldKey,
        public FormPartType $partType,
        public string $label,
        public bool $required,
        public ?array $options = null,
        public ?string $validationRegex = null,
        public bool $birthdate = false,
    ) {}

    /**
     * 公開用配列へ変換する
     *
     * @return array{
     *     fieldKey: string,
     *     partType: string,
     *     label: string,
     *     required: bool,
     *     options: list<string>|null,
     *     validationRegex: string|null,
     *     birthdate: bool,
     * }
     */
    public function toPublicArray(): array
    {
        return [
            'fieldKey' => $this->fieldKey,
            'partType' => $this->partType->value,
            'label' => $this->label,
            'required' => $this->required,
            'options' => $this->options,
            'validationRegex' => $this->validationRegex,
            'birthdate' => $this->birthdate,
        ];
    }
}
