<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Dto\ThemeTopLayoutPayload;
use App\Domain\ThemeImport\Exceptions\InvalidThemeTopLayoutArchive;
use App\Enums\TopSectionsSettingKey;
use App\Models\ThemeTopLayoutArchive;
use App\Support\ThemeImportSlug;
use InvalidArgumentException;

/**
 * テーマ slug ごとの TOP レイアウト退避・復元
 *
 * 取込・テーマ切替・削除から呼び、ライブ 5 キーの退避と復元を担う
 */
final readonly class ThemeTopLayoutArchiveService
{
    /**
     * @param SettingReadService  $settingRead  ライブ設定読取
     * @param SettingWriteService $settingWrite ライブ設定書込
     * @param TopSectionsService  $topSections  TOP html / articles 検証
     */
    public function __construct(
        private SettingReadService $settingRead,
        private SettingWriteService $settingWrite,
        private TopSectionsService $topSections,
    ) {}

    /**
     * いまのライブ TOP を指定 slug へ退避する。ライブは変えない
     *
     * @param string $themeSlug 退避先テーマ
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public function archiveLive(string $themeSlug): void
    {
        $this->persist($themeSlug, $this->payloadFromSnapshot($this->settingRead->snapshot()));
    }

    /**
     * 指定 snapshot の TOP を slug へ退避する。ライブは変えない
     *
     * @param string          $themeSlug 退避先テーマ
     * @param SettingSnapshot $snapshot  退避するライブ
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public function archiveFromSnapshot(string $themeSlug, SettingSnapshot $snapshot): void
    {
        $this->persist($themeSlug, $this->payloadFromSnapshot($snapshot));
    }

    /**
     * 抽出結果などをアーカイブへ書く。ライブは変えない
     *
     * @param string      $themeSlug       対象テーマ
     * @param string      $topSectionsJson TOP sections JSON
     * @param string|null $topPageDisplay  省略時は設定既定
     * @param string|null $topPageSlug     省略時は設定既定
     *
     * @throws InvalidArgumentException        Slug is empty, reserved, or invalid.
     * @throws InvalidThemeTopLayoutArchive    Sections JSON is invalid or unknown type.
     */
    public function put(
        string $themeSlug,
        string $topSectionsJson,
        ?string $topPageDisplay = null,
        ?string $topPageSlug = null,
    ): void {
        $this->assertValidSections($topSectionsJson);
        $empty = ThemeTopLayoutPayload::empty();
        $this->persist($themeSlug, new ThemeTopLayoutPayload(
            topSections: $topSectionsJson,
            topPageDisplay: TopPageMode::fromSetting($topPageDisplay ?? $empty->topPageDisplay)->value,
            topPageSlug: $topPageSlug ?? $empty->topPageSlug,
            topMetaTitle: $empty->topMetaTitle,
            topMetaDescription: $empty->topMetaDescription,
        ));
    }

    /**
     * アーカイブをライブへ戻す。行が無ければ空 TOP（デモ HTML は入れない）
     *
     * @param string $themeSlug 復元元テーマ
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public function restoreLive(string $themeSlug): void
    {
        ThemeImportSlug::assertValid($themeSlug);
        $payload = $this->find($themeSlug) ?? ThemeTopLayoutPayload::empty();
        $this->settingWrite->saveValues($payload->toSettingMap());
    }

    /**
     * 指定 slug のアーカイブ行を消す。ライブは変えない
     *
     * @param string $themeSlug 対象テーマ
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public function forget(string $themeSlug): void
    {
        ThemeImportSlug::assertValid($themeSlug);
        ThemeTopLayoutArchive::query()->where('theme_slug', $themeSlug)->delete();
    }

    /**
     * 保存済み塊。無ければ null
     *
     * @param string $themeSlug 対象テーマ
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    public function find(string $themeSlug): ?ThemeTopLayoutPayload
    {
        ThemeImportSlug::assertValid($themeSlug);
        $row = ThemeTopLayoutArchive::query()->where('theme_slug', $themeSlug)->first();
        if ($row === null) {
            return null;
        }

        return ThemeTopLayoutPayload::fromStored($row->payload);
    }

    /**
     * アーカイブ行を upsert する
     *
     * @param string                $themeSlug 対象テーマ
     * @param ThemeTopLayoutPayload $payload   退避する塊
     *
     * @throws InvalidArgumentException Slug is empty, reserved, or invalid.
     */
    private function persist(string $themeSlug, ThemeTopLayoutPayload $payload): void
    {
        ThemeImportSlug::assertValid($themeSlug);
        ThemeTopLayoutArchive::query()->updateOrCreate(
            ['theme_slug' => $themeSlug],
            ['payload' => $payload->toStored()],
        );
    }

    /**
     * snapshot の TOP 5 キーを塊にする
     *
     * @param SettingSnapshot $snapshot 設定 snapshot
     */
    private function payloadFromSnapshot(SettingSnapshot $snapshot): ThemeTopLayoutPayload
    {
        $empty = ThemeTopLayoutPayload::empty();

        return new ThemeTopLayoutPayload(
            topSections: (string) ($snapshot->get(TopSectionsSettingKey::Sections->value) ?? $empty->topSections),
            topPageDisplay: (string) ($snapshot->get(TopSectionsSettingKey::Display->value) ?? $empty->topPageDisplay),
            topPageSlug: (string) ($snapshot->get(TopSectionsSettingKey::Slug->value) ?? $empty->topPageSlug),
            topMetaTitle: (string) ($snapshot->get(TopSectionsSettingKey::MetaTitle->value) ?? $empty->topMetaTitle),
            topMetaDescription: (string) (
                $snapshot->get(TopSectionsSettingKey::MetaDescription->value) ?? $empty->topMetaDescription
            ),
        );
    }

    /**
     * 未知 type を含む JSON は拒否する
     *
     * @param string $topSectionsJson TOP sections JSON
     *
     * @throws InvalidThemeTopLayoutArchive Sections JSON is invalid or unknown type.
     */
    private function assertValidSections(string $topSectionsJson): void
    {
        $errors = $this->topSections->validateAdminSettings([
            TopSectionsSettingKey::Sections->value => $topSectionsJson,
        ]);
        if ($errors === []) {
            return;
        }

        throw new InvalidThemeTopLayoutArchive(
            $errors[TopSectionsSettingKey::Sections->value] ?? [],
        );
    }
}
