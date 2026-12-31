<?php

declare(strict_types=1);

namespace App\Domain\Member\Dto;

/**
 * 会員ログイン履歴へ保存するHTTP接続情報
 */
final readonly class MemberLoginContext
{
    /**
     * @param  string|null $userAgent User-Agent
     * @param  string|null $ipAddress 接続元IP
     */
    public function __construct(
        public ?string $userAgent,
        public ?string $ipAddress,
    ) {}
}
