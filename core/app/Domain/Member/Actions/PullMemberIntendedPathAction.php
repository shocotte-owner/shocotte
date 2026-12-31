<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberIntendedPath;
use Illuminate\Http\Request;

/**
 * セッションの戻り先を取り出し、ログイン URL へ載せ替える
 */
final readonly class PullMemberIntendedPathAction
{
    /**
     * @param MemberIntendedPath $intendedPath 戻り先
     */
    public function __construct(
        private MemberIntendedPath $intendedPath,
    ) {}

    /**
     * @param  Request $request HTTP リクエスト
     */
    public function execute(Request $request): ?string
    {
        return $this->intendedPath->pull($request);
    }
}
