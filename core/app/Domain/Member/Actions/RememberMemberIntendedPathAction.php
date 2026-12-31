<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberIntendedPath;
use Illuminate\Http\Request;

/**
 * 会員登録前の戻り先をセッションへ残す
 */
final readonly class RememberMemberIntendedPathAction
{
    /**
     * @param MemberIntendedPath $intendedPath 戻り先
     */
    public function __construct(
        private MemberIntendedPath $intendedPath,
    ) {}

    /**
     * @param mixed   $raw     登録リクエストの redirect
     * @param Request $request HTTP リクエスト
     */
    public function execute(mixed $raw, Request $request): void
    {
        $this->intendedPath->remember($raw, $request);
    }
}
