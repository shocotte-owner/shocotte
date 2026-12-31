<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Dto;

/**
 * 登録の途中で一度だけ返す秘密情報
 *
 * 要求の再取得には載せない。
 */
final readonly class AdminLoginEnrollmentMaterial
{
    /**
     * @param  string|null       $manualKey     手入力用の秘密鍵
     * @param  string|null       $qrSvg         ローカル生成の QR
     * @param  list<string>|null $recoveryCodes 初回表示のリカバリーコード
     */
    public function __construct(
        public ?string $manualKey = null,
        public ?string $qrSvg = null,
        public ?array $recoveryCodes = null,
    ) {}
}
