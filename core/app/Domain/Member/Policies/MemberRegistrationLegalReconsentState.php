<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\User;

/**
 * 会員の規約再同意（mandate 版との差分）判定
 */
final readonly class MemberRegistrationLegalReconsentState
{
    /**
     * @param  SettingReadService                         $settingRead       設定読取
     * @param  MemberRegistrationLegalTranslatableService $legalTranslatable 規約 HTML translatable
     * @param  PublicLocaleConfigService                  $publicLocale      公開 locale 解決
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberRegistrationLegalTranslatableService $legalTranslatable,
        private PublicLocaleConfigService $publicLocale,
    ) {}

    /**
     * settings に保存された要同意版 ID（未設定・不正は null）
     */
    public function mandatedVersionId(): ?int
    {
        $raw = trim((string) $this->settingRead->value(
            MemberRegistrationLegalSettingKey::MandatedVersionId->value,
            '',
        ));
        if ($raw === '' || ! ctype_digit($raw)) {
            return null;
        }

        return (int) $raw;
    }

    /**
     * mandate 版が存在し、会員が未同意のとき true
     *
     * @param  User $user 対象ユーザー
     */
    public function memberNeedsReconsent(User $user): bool
    {
        if (! $user->isCustomer()) {
            return false;
        }

        $mandated = $this->mandatedVersionPayload(null);
        if ($mandated === null) {
            return false;
        }

        $agreedId = $user->member_registration_legal_version_id;

        return $agreedId === null || (int) $agreedId !== $mandated['id'];
    }

    /**
     * API 向け mandate 版スナップショット（行が無いとき null）
     *
     * @param  string|null $visitorLocale 訪問者 locale（null 時は主言語で解決）
     * @return array{id: int, privacy_html: string, terms_html: string}|null
     */
    public function mandatedVersionPayload(?string $visitorLocale): ?array
    {
        $id = $this->mandatedVersionId();
        if ($id === null) {
            return null;
        }

        $row = MemberRegistrationLegalVersion::query()->find($id);
        if ($row === null) {
            return null;
        }

        $locale = $visitorLocale ?? $this->publicLocale->primaryLocale();

        return [
            'id' => $row->id,
            'privacy_html' => $this->legalTranslatable->resolveStoredHtml(
                $row->privacy_html,
                $locale,
            ),
            'terms_html' => $this->legalTranslatable->resolveStoredHtml(
                $row->terms_html,
                $locale,
            ),
        ];
    }

    /**
     * 会員 API 用の再同意状態を返す
     *
     * @param  User        $user          対象ユーザー
     * @param  string|null $visitorLocale 訪問者 locale
     * @return array<string, mixed>
     */
    public function memberPayload(User $user, ?string $visitorLocale): array
    {
        if (! $user->isCustomer()) {
            return [];
        }

        $required = $this->memberNeedsReconsent($user);
        $payload = [
            'member_registration_legal_reconsent_required' => $required,
        ];
        if ($required) {
            $payload['member_registration_legal_mandated_version'] = $this->mandatedVersionPayload(
                $visitorLocale,
            );
        }

        return $payload;
    }
}
