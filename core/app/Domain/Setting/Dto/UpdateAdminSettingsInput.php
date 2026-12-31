<?php

declare(strict_types=1);

namespace App\Domain\Setting\Dto;

/**
 * 管理設定更新の入力
 */
final readonly class UpdateAdminSettingsInput
{
    /**
     * @param array<string, string|null> $settings               Wire形式の設定値
     * @param boolean                    $requestMemberReconsent 規約再同意を求めるか
     * @param integer                    $actorId                操作者ID
     * @param string|null                $clientIp               操作者の IP
     */
    public function __construct(
        public array $settings,
        public bool $requestMemberReconsent,
        public int $actorId,
        public ?string $clientIp = null,
    ) {}
}
