<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Dto;

use App\Enums\TopSectionsSettingKey;

/**
 * テーマ 1 件分の TOP レイアウト（設定 5 キーの塊）
 */
final readonly class ThemeTopLayoutPayload
{
    /**
     * @param string $topSections        TOP sections JSON
     * @param string $topPageDisplay     TOP page display
     * @param string $topPageSlug        TOP page slug
     * @param string $topMetaTitle       TOP meta title
     * @param string $topMetaDescription TOP meta description
     */
    public function __construct(
        public string $topSections,
        public string $topPageDisplay,
        public string $topPageSlug,
        public string $topMetaTitle,
        public string $topMetaDescription,
    ) {}

    /**
     * アーカイブ無し・不正 payload の既定（デモ HTML は入れない）
     */
    public static function empty(): self
    {
        return new self(
            topSections: TopSectionsSettingKey::Sections->configuredDefault() ?? '[]',
            topPageDisplay: TopSectionsSettingKey::Display->configuredDefault() ?? 'sections',
            topPageSlug: TopSectionsSettingKey::Slug->configuredDefault() ?? '',
            topMetaTitle: TopSectionsSettingKey::MetaTitle->configuredDefault() ?? '',
            topMetaDescription: TopSectionsSettingKey::MetaDescription->configuredDefault() ?? '',
        );
    }

    /**
     * DB JSON から読む。欠け・型違いは既定値
     *
     * @param mixed $payload 保存された JSON
     */
    public static function fromStored(mixed $payload): self
    {
        if (! is_array($payload)) {
            return self::empty();
        }

        $empty = self::empty();

        return new self(
            topSections: self::stringField($payload, TopSectionsSettingKey::Sections, $empty->topSections),
            topPageDisplay: self::stringField($payload, TopSectionsSettingKey::Display, $empty->topPageDisplay),
            topPageSlug: self::stringField($payload, TopSectionsSettingKey::Slug, $empty->topPageSlug),
            topMetaTitle: self::stringField($payload, TopSectionsSettingKey::MetaTitle, $empty->topMetaTitle),
            topMetaDescription: self::stringField(
                $payload,
                TopSectionsSettingKey::MetaDescription,
                $empty->topMetaDescription,
            ),
        );
    }

    /**
     * アーカイブ JSON 用の連想配列
     *
     * @return array<string, string>
     */
    public function toStored(): array
    {
        return [
            TopSectionsSettingKey::Sections->value => $this->topSections,
            TopSectionsSettingKey::Display->value => $this->topPageDisplay,
            TopSectionsSettingKey::Slug->value => $this->topPageSlug,
            TopSectionsSettingKey::MetaTitle->value => $this->topMetaTitle,
            TopSectionsSettingKey::MetaDescription->value => $this->topMetaDescription,
        ];
    }

    /**
     * ライブ設定へ書くマップ
     *
     * @return array<string, string>
     */
    public function toSettingMap(): array
    {
        return $this->toStored();
    }

    /**
     * 文字列フィールドを読む
     *
     * @param array<string, mixed>  $payload 保存 JSON
     * @param TopSectionsSettingKey $key     設定キー
     * @param string                $default 欠け・型違いの既定
     */
    private static function stringField(
        array $payload,
        TopSectionsSettingKey $key,
        string $default,
    ): string {
        $value = $payload[$key->value] ?? null;

        return is_string($value) ? $value : $default;
    }
}
