<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Services\SettingWriteService;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/** {@see TopSettingsTranslatableCodec} の encode / decode 補助 */
final class TopSettingsTranslatableCodecTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * 保存済み文字列の全非空 locale 値を返す
     *
     * @throws JsonException|BindingResolutionException JSON encode failed.
     */
    public function test_stored_text_all_locales_collects_non_empty_values(): void
    {
        $this->enablePublicI18n();
        $codec = $this->app->make(TopSettingsTranslatableCodec::class);

        self::assertSame([], $codec->storedTextAllLocales(null));
        self::assertSame([], $codec->storedTextAllLocales(''));
        self::assertSame(['<p>Plain</p>'], $codec->storedTextAllLocales('<p>Plain</p>'));

        $json = json_encode([
            'ja' => '<p>日本語</p>',
            'en' => '<p>English</p>',
        ], JSON_THROW_ON_ERROR);

        self::assertSame(
            ['<p>日本語</p>', '<p>English</p>'],
            $codec->storedTextAllLocales($json),
        );
    }

    /** 公開多言語 OFF でも public_locales 上の ja/en bodyHtml は通る */
    public function test_body_html_wire_accepts_declared_locales_when_i18n_off(): void
    {
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
        ]);

        $wire = $this->app->make(TranslatableContentService::class);
        self::assertSame(['ja'], $wire->allowedWireLocales());
        self::assertSame(['ja', 'en'], $wire->allowedThemeContentLocales());

        $codec = $this->app->make(TopSettingsTranslatableCodec::class);
        self::assertSame([], $codec->validateBodyHtmlWireLocales([
            'ja' => '<p>日本語</p>',
            'en' => '<p>English</p>',
        ]));
    }

    /** 許可外 locale は「文字列」ではなく許可外である旨を返す */
    public function test_locale_map_rejects_undeclared_locale_with_not_allowed_message(): void
    {
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja',
        ]);

        $codec = $this->app->make(TopSettingsTranslatableCodec::class);
        $errors = $codec->validateBodyHtmlWireLocales([
            'ja' => '<p>日本語</p>',
            'en' => '<p>English</p>',
        ]);

        self::assertCount(1, $errors);
        self::assertSame(
            __('admin.settings_validation.locale_not_allowed', ['locale' => 'en']),
            $errors[0],
        );
    }

    /** 値が文字列でないときは値の型を指摘する */
    public function test_locale_map_rejects_non_string_value_with_value_message(): void
    {
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
        ]);

        $codec = $this->app->make(TopSettingsTranslatableCodec::class);
        $errors = $codec->validateBodyHtmlWireLocales([
            'ja' => '<p>ok</p>',
            'en' => ['nested' => 'no'],
        ]);

        self::assertCount(1, $errors);
        self::assertSame(
            __('admin.settings_validation.locale_value_not_string', ['locale' => 'en']),
            $errors[0],
        );
    }
}
