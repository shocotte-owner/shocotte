<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Member\Actions\PullMemberIntendedPathAction;
use App\Domain\Member\Actions\VerifyMemberEmailAction;
use App\Domain\Member\Builders\MemberLoginFrontUrl;
use App\Domain\Member\Exceptions\InvalidMemberEmailVerificationLink;
use App\Domain\Member\Exceptions\MemberEmailVerificationForbidden;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * 会員メールアドレス確認（署名付きリンク）
 */
readonly class MemberEmailVerificationController
{
    /**
     * @param  VerifyMemberEmailAction      $verifyMemberEmail 確認処理
     * @param  PullMemberIntendedPathAction $pullIntendedPath  登録前の戻り先
     */
    public function __construct(
        private VerifyMemberEmailAction $verifyMemberEmail,
        private PullMemberIntendedPathAction $pullIntendedPath,
    ) {}

    /**
     * 署名検証済みリクエストで確認し、フロントログインへリダイレクト
     *
     * @param  Request $request HTTP リクエスト
     * @param  integer $id      ユーザー ID
     * @param  string  $hash    Sha1(email)
     */
    public function verify(Request $request, int $id, string $hash): RedirectResponse
    {
        try {
            $this->verifyMemberEmail->execute($id, $hash);
        } catch (InvalidMemberEmailVerificationLink) {
            return redirect()->away(MemberLoginFrontUrl::afterEmailVerification(false, null));
        } catch (MemberEmailVerificationForbidden) {
            abort(403);
        }

        return redirect()->away(
            MemberLoginFrontUrl::afterEmailVerification(true, $this->pullIntendedPath->execute($request)),
        );
    }
}
