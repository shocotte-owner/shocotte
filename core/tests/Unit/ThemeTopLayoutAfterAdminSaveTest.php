<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Services\ThemeTopLayoutAfterAdminSave;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Models\ThemeTopLayoutArchive;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/** 管理設定保存後の TOP アーカイブ切替 */
final class ThemeTopLayoutAfterAdminSaveTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * active_theme が同じなら TOP 保存相当でもアーカイブしない
     *
     * @throws JsonException|BindingResolutionException JSON encode failed.
     */
    public function test_run_after_persist_is_noop_when_theme_unchanged(): void
    {
        $html = $this->htmlSectionsJson('live-html', '<p>保存した本文</p>');
        $this->writeLive($html);
        $snapshot = $this->app->make(SettingReadService::class)->snapshot();
        $after = $snapshot->with([
            TopSectionsSettingKey::Sections->value => $this->htmlSectionsJson('other', '<p>別本文</p>'),
        ]);

        $this->app->make(ThemeTopLayoutAfterAdminSave::class)->runAfterPersist($snapshot, $after);

        self::assertSame(0, ThemeTopLayoutArchive::query()->count());
        self::assertSame($html, $this->liveValue(TopSectionsSettingKey::Sections));
    }

    /**
     * 切替は保存前ライブを旧 slug へ退避し、新 slug を戻す
     *
     * @throws JsonException|BindingResolutionException JSON encode failed.
     */
    public function test_run_after_persist_archives_before_and_restores_destination(): void
    {
        $defaultHtml = $this->htmlSectionsJson('default-html', '<p>切替前</p>');
        $journalHtml = $this->htmlSectionsJson('journal-html', '<p>journal</p>');
        $this->writeLive($defaultHtml);
        $this->app->make(ThemeTopLayoutArchiveService::class)->put('journal', $journalHtml);
        $before = $this->app->make(SettingReadService::class)->snapshot();
        $after = $before->with(['active_theme' => 'journal']);

        $this->app->make(ThemeTopLayoutAfterAdminSave::class)->runAfterPersist($before, $after);

        self::assertSame($journalHtml, $this->liveValue(TopSectionsSettingKey::Sections));
        $storedDefault = $this->app->make(ThemeTopLayoutArchiveService::class)->find('default');
        self::assertNotNull($storedDefault);
        self::assertSame($defaultHtml, $storedDefault->topSections);
    }

    /**
     * html 1 件の JSON
     *
     * @param  string $id       セクション ID
     * @param  string $bodyHtml 本文
     *
     * @throws JsonException JSON encode failed.
     */
    private function htmlSectionsJson(string $id, string $bodyHtml): string
    {
        return json_encode([
            ['id' => $id, 'type' => 'html', 'bodyHtml' => $bodyHtml],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * ライブ TOP を書く
     *
     * @param string $sectionsJson TOP sections JSON
     */
    private function writeLive(string $sectionsJson): void
    {
        (new SettingWriteService)->saveValues([
            TopSectionsSettingKey::Sections->value => $sectionsJson,
        ]);
    }

    /**
     * ライブ設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveValue(TopSectionsSettingKey $key): ?string
    {
        $value = Setting::query()->where('key', $key->value)->value('value');

        return $value === null ? null : (string) $value;
    }
}
