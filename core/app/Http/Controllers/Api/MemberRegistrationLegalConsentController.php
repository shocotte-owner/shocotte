<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Member\Actions\RecordMemberRegistrationLegalConsentAction;
use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentUnavailable;
use App\Http\Requests\MemberRegistrationLegalConsentRequest;
use App\Http\Resources\MemberProfileResource;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;

/**
 * 会員の規約／プライバシー再同意
 */
readonly class MemberRegistrationLegalConsentController
{
    /**
     * @param  RecordMemberRegistrationLegalConsentAction $recordConsent        再同意記録
     * @param  ResolveVisitorLocaleAction                 $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private RecordMemberRegistrationLegalConsentAction $recordConsent,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /**
     * mandate 版への同意を記録する
     *
     * @param  MemberRegistrationLegalConsentRequest $request HTTP リクエスト
     */
    public function store(MemberRegistrationLegalConsentRequest $request): JsonResponse
    {
        try {
            $profile = $this->recordConsent->execute(
                AuthenticatedUser::require($request),
                $this->resolveVisitorLocale->execute($request),
            );
        } catch (MemberRegistrationLegalConsentUnavailable) {
            return response()->json([
                'message' => __('public.errors.reconsent_not_required'),
            ], 422);
        }

        return response()->json([
            'ok' => true,
            'user' => MemberProfileResource::make($profile)->resolve(),
        ]);
    }
}
