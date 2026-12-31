<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Domain\Media\Dto\MediaHtmlReference;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Services\FooterSettingsTranslatableService;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\PublicSiteFooterSettingKey;
use App\Enums\TopSectionsSettingKey;
use App\Enums\Visibility;
use App\Models\MemberRegistrationLegalVersion;
use App\Support\SiteSettings;
use JsonException;

/**
 * 設定・会員規約版に保存された運用 HTML / JSON 文字列を集める
 *
 * 今の公開面に出ていない保存値は serveAs null（未参照ファイルは 404 のまま）
 */
final readonly class MediaSettingHtmlCollector
{
    /**
     * @param SettingReadService                         $settingRead 設定読取
     * @param TopSectionsService                         $topSections TOP json の html 抽出
     * @param FooterSettingsTranslatableService          $footer      フッター translatable HTML
     * @param MemberRegistrationLegalTranslatableService $legalHtml   規約 HTML translatable
     */
    public function __construct(
        private SettingReadService $settingRead,
        private TopSectionsService $topSections,
        private FooterSettingsTranslatableService $footer,
        private MemberRegistrationLegalTranslatableService $legalHtml,
    ) {}

    /**
     * 設定 HTML 参照（未表示の保存値を含む）
     *
     * @return list<MediaHtmlReference>
     */
    public function references(): array
    {
        $snapshot = $this->settingRead->snapshot();
        $refs = [];

        foreach (SiteSettings::definitions() as $key => $definition) {
            if ($definition['type'] !== 'html' && $definition['type'] !== 'json') {
                continue;
            }

            $value = (string) ($snapshot->get($key) ?? '');
            if ($value === '') {
                continue;
            }

            $usedIn = $this->usedInForKey($key);
            $serveAs = $this->serveAs($key, $definition, $snapshot);
            foreach ($this->haystacks($key, $definition['type'], $value) as $html) {
                $refs[] = new MediaHtmlReference($html, $serveAs, $usedIn);
            }
        }

        return [...$refs, ...$this->legalVersionReferences()];
    }

    /**
     * @param  string                                    $key        設定キー
     * @param  array{type: string, public_visible: bool} $definition 定義
     * @param  SettingSnapshot                           $snapshot   設定
     */
    private function serveAs(string $key, array $definition, SettingSnapshot $snapshot): ?Visibility
    {
        if ($key === TopSectionsSettingKey::Sections->value) {
            return TopPageMode::fromSetting(
                $snapshot->get(TopSectionsSettingKey::Display->value),
            ) === TopPageMode::Sections ? Visibility::Public : null;
        }

        if (
            $key === MemberRegistrationLegalSettingKey::PrivacyHtml->value
            || $key === MemberRegistrationLegalSettingKey::TermsHtml->value
        ) {
            return $this->legalHtmlServeAs($snapshot);
        }

        if ($definition['type'] === 'html') {
            return Visibility::Public;
        }

        return $definition['public_visible'] ? Visibility::Public : null;
    }

    /**
     * 会員規約 HTML が今どの閲覧者向けか
     *
     * @param  SettingSnapshot $snapshot 設定
     */
    private function legalHtmlServeAs(SettingSnapshot $snapshot): ?Visibility
    {
        if ($snapshot->get(MemberRegistrationLegalSettingKey::Enabled->value, '0') !== '1') {
            return null;
        }

        if ($snapshot->get('member_registration_enabled', '1') === '1') {
            return Visibility::Public;
        }

        return Visibility::Member;
    }

    /**
     * @param  string $key   設定キー
     * @param  string $type  HTML または json
     * @param  string $value 保存値
     * @return list<string>
     */
    private function haystacks(string $key, string $type, string $value): array
    {
        if ($key === TopSectionsSettingKey::Sections->value) {
            return $this->topSections->htmlBodies($value);
        }

        if ($type === 'html') {
            if (
                $key === PublicSiteFooterSettingKey::DescriptionHtml->value
                || $key === PublicSiteFooterSettingKey::CopyrightHtml->value
            ) {
                return $this->footer->storedHtmlAllLocales($value);
            }

            if (
                $key === MemberRegistrationLegalSettingKey::PrivacyHtml->value
                || $key === MemberRegistrationLegalSettingKey::TermsHtml->value
            ) {
                return $this->legalHtml->storedHtmlAllLocales($value);
            }

            return [$value];
        }

        return $this->jsonStringLeaves($this->decodeJson($value));
    }

    /**
     * @param  mixed $node デコードした JSON
     * @return list<string>
     */
    private function jsonStringLeaves(mixed $node): array
    {
        if (is_string($node) && $node !== '') {
            return [$node];
        }

        if (! is_array($node)) {
            return [];
        }

        $leaves = [];
        foreach ($node as $child) {
            foreach ($this->jsonStringLeaves($child) as $leaf) {
                $leaves[] = $leaf;
            }
        }

        return $leaves;
    }

    /**
     * @param  string $json JSON 文字列
     */
    private function decodeJson(string $json): mixed
    {
        try {
            return json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }
    }

    /**
     * 過去の規約版（再同意）。会員のみ
     *
     * @return list<MediaHtmlReference>
     */
    private function legalVersionReferences(): array
    {
        $usedIn = $this->usedInForKey(MemberRegistrationLegalSettingKey::PrivacyHtml->value);
        $refs = [];
        $rows = MemberRegistrationLegalVersion::query()->get(['privacy_html', 'terms_html']);
        foreach ($rows as $row) {
            foreach ([$row->privacy_html, $row->terms_html] as $html) {
                if ($html === '') {
                    continue;
                }

                $refs[] = new MediaHtmlReference($html, Visibility::Member, $usedIn);
            }
        }

        return $refs;
    }

    /**
     * @param  string $key 設定キー
     * @return array{type: string, url: string, label: string}
     */
    private function usedInForKey(string $key): array
    {
        return match (true) {
            $key === TopSectionsSettingKey::Sections->value => [
                'type' => 'setting',
                'url' => '/admin/top',
                'label' => __('admin.ui.media.usageTop'),
            ],
            str_starts_with($key, 'site_footer_') => [
                'type' => 'setting',
                'url' => '/admin/settings/footer',
                'label' => __('admin.ui.media.usageFooter'),
            ],
            $key === 'nav_items' => [
                'type' => 'setting',
                'url' => '/admin/settings/nav',
                'label' => __('admin.ui.media.usageNav'),
            ],
            str_starts_with($key, 'member_registration_') => [
                'type' => 'setting',
                'url' => '/admin/settings/member',
                'label' => __('admin.ui.media.usageMember'),
            ],
            default => [
                'type' => 'setting',
                'url' => '/admin/settings/mail',
                'label' => __('admin.ui.media.usageMail'),
            ],
        };
    }
}
