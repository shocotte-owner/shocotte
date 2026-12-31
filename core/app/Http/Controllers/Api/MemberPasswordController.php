<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Member\Actions\UpdateMemberPasswordAction;
use App\Domain\Member\Exceptions\InvalidCurrentMemberPassword;
use App\Http\Requests\MemberPasswordUpdateRequest;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

/**
 * 会員パスワード変更
 */
readonly class MemberPasswordController
{
    /**
     * 依存注入
     *
     * @param  UpdateMemberPasswordAction $updateMemberPassword パスワード更新
     */
    public function __construct(
        private UpdateMemberPasswordAction $updateMemberPassword,
    ) {}

    /**
     * パスワード更新
     *
     * @param  MemberPasswordUpdateRequest $request HTTP リクエスト
     */
    public function update(MemberPasswordUpdateRequest $request): JsonResponse
    {
        $user = AuthenticatedUser::require($request);

        try {
            $this->updateMemberPassword->execute(
                $user,
                (string) $request->validated('current_password'),
                (string) $request->validated('password'),
            );
        } catch (InvalidCurrentMemberPassword) {
            throw ValidationException::withMessages([
                'current_password' => [__('public.validation.current_password')],
            ]);
        }

        return response()->json(['ok' => true]);
    }
}
