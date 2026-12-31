<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\ShowMemberProfileAction;
use App\Domain\Member\Actions\UpdateMemberProfileAction;
use App\Domain\Member\Exceptions\MemberEmailAlreadyInUse;
use App\Http\Requests\MemberProfileUpdateRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\User;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * 会員プロフィール
 */
readonly class MemberProfileController
{
    /**
     * 依存注入
     *
     * @param  ShowMemberProfileAction    $showMemberProfile    プロフィール取得
     * @param  UpdateMemberProfileAction  $updateMemberProfile  プロフィール更新
     * @param  ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ShowMemberProfileAction $showMemberProfile,
        private UpdateMemberProfileAction $updateMemberProfile,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * プロフィール取得
     *
     * @param  Request $request HTTP リクエスト
     */
    public function show(Request $request): JsonResponse
    {
        $profile = $this->showMemberProfile->execute(
            self::member($request),
            $this->resolveVisitorLocale->execute($request),
        );

        return response()->json(MemberProfileResource::make($profile)->resolve());
    }

    /**
     * プロフィール更新
     *
     * @param  MemberProfileUpdateRequest $request HTTP リクエスト
     */
    public function update(MemberProfileUpdateRequest $request): JsonResponse
    {
        try {
            $profile = $this->updateMemberProfile->execute(
                self::member($request),
                $request->validated(),
                $this->resolveVisitorLocale->execute($request),
                $request->ip(),
            );
        } catch (MemberEmailAlreadyInUse) {
            throw ValidationException::withMessages([
                'email' => [__('public.validation.unique', [
                    'attribute' => __('public.validation.attributes.email'),
                ])],
            ]);
        }

        return response()->json(MemberProfileResource::make($profile)->resolve());
    }

    /**
     * Middlewareが保証した会員ユーザーを返す
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function member(Request $request): User
    {
        return AuthenticatedUser::require($request);
    }
}
