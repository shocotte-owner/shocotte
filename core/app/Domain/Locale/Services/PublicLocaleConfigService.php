<?php

declare(strict_types=1);

namespace App\Domain\Locale\Services;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Locale\Enums\PublicLocaleHeader;
use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Support\AdminLocale;
use App\Support\PublicLocale;
use Illuminate\Http\Request;

/**
 * 公開 locale の site_settings 読取と訪問者 locale 解決
 *
 * 同一リクエスト内の snapshot 共有はコンテナ scoped インスタンスのメモと
 * Request attributes で行う（global request() は使わない）
 */
final class PublicLocaleConfigService
{
    private const string REQUEST_CACHE_KEY = 'shocotte.publicLocaleSettings';

    private ?SettingSnapshot $memoizedSnapshot = null;

    /**
     * @param SettingReadService $settingRead 設定読取
     */
    public function __construct(
        private SettingReadService $settingRead,
    ) {}

    /** 公開多言語が有効か（site_settings の ON/OFF） */
    public function isMultilingualEnabled(): bool
    {
        return $this->cachedSnapshot()->get(PublicLocaleSettingKey::Enabled->value) === '1';
    }

    /**
     * 運用で有効化した公開 locale コード一覧
     *
     * @return list<string>
     */
    public function configuredLocaleCodes(): array
    {
        $snapshot = $this->cachedSnapshot();
        if ($snapshot->get(PublicLocaleSettingKey::Enabled->value) !== '1') {
            return [PublicLocale::fallback()];
        }

        return $this->configuredLocaleCodesFromSnapshot($snapshot);
    }

    /**
     * サイト設定の public_locales に載っている locale 一覧（多言語 ON/OFF を問わない）
     *
     * テーマ取込の bodyHtml / strings シードなど、設定に存在する言語分を受け入れる経路で使う
     *
     * @return list<string>
     */
    public function declaredLocaleCodes(): array
    {
        return $this->configuredLocaleCodesFromSnapshot($this->cachedSnapshot());
    }

    /** 主言語（ヘッダ・Cookie が使えないときの既定） */
    public function primaryLocale(): string
    {
        $snapshot = $this->cachedSnapshot();
        if ($snapshot->get(PublicLocaleSettingKey::Enabled->value) !== '1') {
            return PublicLocale::fallback();
        }

        $raw = $snapshot->get(PublicLocaleSettingKey::Primary->value);

        return PublicLocale::normalizeWithin(
            $raw === null ? null : (string) $raw,
            $this->configuredLocaleCodesFromSnapshot($snapshot),
        );
    }

    /** 未入力 locale のフォールバック先 */
    public function fallbackLocale(): string
    {
        $snapshot = $this->cachedSnapshot();
        if ($snapshot->get(PublicLocaleSettingKey::Enabled->value) !== '1') {
            return PublicLocale::fallback();
        }

        $raw = $snapshot->get(PublicLocaleSettingKey::Fallback->value);

        return PublicLocale::normalizeWithin(
            $raw === null ? null : (string) $raw,
            $this->configuredLocaleCodesFromSnapshot($snapshot),
        );
    }

    /**
     * リクエストから訪問者 locale を解決する
     *
     * 優先順はパス由来ヘッダ、Cookie、主言語。クエリは見ない
     *
     * @param Request $request HTTP リクエスト
     */
    public function resolveFromRequest(Request $request): string
    {
        $snapshot = $this->cachedSnapshot($request);
        if ($snapshot->get(PublicLocaleSettingKey::Enabled->value) !== '1') {
            return PublicLocale::fallback();
        }

        $allowed = $this->configuredLocaleCodesFromSnapshot($snapshot);

        $fromHeader = $this->localeIfAllowed(
            $request->headers->get(PublicLocaleHeader::Visitor->value),
            $allowed,
        );
        if ($fromHeader !== null) {
            return $fromHeader;
        }

        $cookie = $request->cookie(PublicLocaleCookie::Visitor->value);
        $fromCookie = $this->localeIfAllowed(
            is_string($cookie) ? $cookie : null,
            $allowed,
        );
        if ($fromCookie !== null) {
            return $fromCookie;
        }

        $raw = $snapshot->get(PublicLocaleSettingKey::Primary->value);

        return PublicLocale::normalizeWithin(
            $raw === null ? null : (string) $raw,
            $allowed,
        );
    }

    /**
     * 許可リストに含まれる locale だけを返す
     *
     * @param  string|null  $value   入力
     * @param  list<string> $allowed 許可コード
     * @return string|null 許可されたコード。それ以外は null
     */
    private function localeIfAllowed(?string $value, array $allowed): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return in_array($value, $allowed, true) ? $value : null;
    }

    /**
     * snapshot から運用 locale コード一覧を返す
     *
     * @param  SettingSnapshot $snapshot 設定 snapshot
     * @return list<string>
     */
    private function configuredLocaleCodesFromSnapshot(SettingSnapshot $snapshot): array
    {
        $raw = $snapshot->get(PublicLocaleSettingKey::Locales->value)
            ?? PublicLocaleSettingKey::Locales->configuredDefault()
            ?? PublicLocale::fallback();

        $codes = [];
        foreach (explode(',', (string) $raw) as $part) {
            $code = trim($part);
            if ($code !== '' && AdminLocale::isValidLocaleTag($code)) {
                $codes[] = $code;
            }
        }

        $dictionaryCodes = PublicLocale::availableCodes();
        $codes = array_values(array_unique(array_values(array_filter(
            $codes,
            static fn (string $code): bool => in_array($code, $dictionaryCodes, true),
        ))));

        if ($codes === []) {
            return [PublicLocale::fallback()];
        }

        return $codes;
    }

    /**
     * 同一リクエスト内で settings を 1 回だけ読む
     *
     * Request attributes と scoped インスタンスのメモで共有する。global request() は使わない。
     * Request が渡され attributes に未キャッシュのときは、別リクエストのメモを捨てて取り直す
     *
     * @param Request|null $request 対象リクエスト（attributes 共有用）
     */
    private function cachedSnapshot(?Request $request = null): SettingSnapshot
    {
        if ($request !== null && $request->attributes->has(self::REQUEST_CACHE_KEY)) {
            /** @var SettingSnapshot $cached */
            $cached = $request->attributes->get(self::REQUEST_CACHE_KEY);
            $this->memoizedSnapshot = $cached;

            return $cached;
        }

        if ($request !== null) {
            $snapshot = $this->settingRead->snapshot();
            $this->memoizedSnapshot = $snapshot;
            $request->attributes->set(self::REQUEST_CACHE_KEY, $snapshot);

            return $snapshot;
        }

        if ($this->memoizedSnapshot !== null) {
            return $this->memoizedSnapshot;
        }

        $snapshot = $this->settingRead->snapshot();
        $this->memoizedSnapshot = $snapshot;

        return $snapshot;
    }
}
