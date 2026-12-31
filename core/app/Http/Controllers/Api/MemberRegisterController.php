<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\RegisterMemberAction;
use App\Domain\Member\Actions\RememberMemberIntendedPathAction;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Exceptions\MemberEmailAlreadyInUse;
use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentRequired;
use App\Http\Requests\MemberRegisterRequest;
use App\Http\Resources\MemberProfileResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 会員登録
 */
readonly class MemberRegisterController
{
    /**
     * @param  RegisterMemberAction             $registerMember       会員登録
     * @param  ResolveVisitorLocaleAction       $resolveVisitorLocale 訪問者 locale
     * @param  RememberMemberIntendedPathAction $rememberIntendedPath 登録前の戻り先
     */
    public function __construct(
        private RegisterMemberAction $registerMember,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
        private RememberMemberIntendedPathAction $rememberIntendedPath,
    ) {}

    /**
     * 会員登録。確認 OFF 時はログイン状態にしてユーザーを返す。
     * 確認 ON 時は確認メールを送り、セッションは開始しない
     *
     * @param MemberRegisterRequest $request HTTP リクエスト
     *
     * @throws Throwable 失敗した場合.
     */
    public function store(MemberRegisterRequest $request): JsonResponse
    {
        try {
            $result = $this->registerMember->execute(
                $request->validated(),
                new MemberLoginContext($request->userAgent(), $request->ip()),
                $this->resolveVisitorLocale->execute($request),
            );
        } catch (MemberEmailAlreadyInUse) {
            throw ValidationException::withMessages([
                'email' => [__('public.validation.unique', [
                    'attribute' => __('public.validation.attributes.email'),
                ])],
            ]);
        } catch (MemberRegistrationLegalConsentRequired $e) {
            throw ValidationException::withMessages(
                array_fill_keys($e->missingFields, __('public.errors.consent_required')),
            );
        }

        $this->rememberIntendedPath->execute($request->input('redirect'), $request);

        if ($result->emailVerificationRequired) {
            return response()->json([
                'emailVerificationRequired' => true,
            ], 201);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $profile = $result->profile;
        if ($profile === null) {
            abort(500);
        }

        return response()->json([
            'user' => MemberProfileResource::make($profile)->resolve(),
        ], 201);
    }
}
