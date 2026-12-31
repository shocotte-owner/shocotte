<?php

declare(strict_types=1);

namespace App\Domain\Setting\Dto;

/**
 * 管理設定一覧の1要素
 */
final readonly class AdminSettingData
{
    /**
     * @param string            $key           設定キー
     * @param string|null       $value         設定値
     * @param boolean           $publicVisible 公開可否
     * @param string            $type          入力種別（text / boolean 等）
     * @param list<string>|null $options       Select の候補値
     * @param string|null       $helpKey       管理 i18n ヘルプキー
     */
    public function __construct(
        public string $key,
        public ?string $value,
        public bool $publicVisible,
        public string $type = 'text',
        public ?array $options = null,
        public ?string $helpKey = null,
    ) {}
}
