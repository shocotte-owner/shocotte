<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Normalizers\MemberLoginClientSummary;
use App\Domain\Member\Services\MemberLoginHistoryLimits;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberLoginHistorySettingKey;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * {@see MemberLoginHistoryLimits} と UA 要約の単体契約
 */
final class MemberLoginHistoryLimitsTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 保持上限 ON のとき最大件数は 1〜100 にクランプされる */
    public function test_resolved_retention_max_clamps_to_absolute_max(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::RetentionLimited->value)
            ->update(['value' => '1']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::MaxEntries->value)
            ->update(['value' => '999']);

        self::assertSame(100, $this->app->make(MemberLoginHistoryLimits::class)->resolvedRetentionMax());
    }

    /** 保持上限 OFF のときは削除しない（null） */
    public function test_resolved_retention_max_is_null_when_unlimited(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::RetentionLimited->value)
            ->update(['value' => '0']);

        self::assertNull($this->app->make(MemberLoginHistoryLimits::class)->resolvedRetentionMax());
    }

    /** 表示件数の既定は 10 */
    public function test_resolved_display_max_defaults_to_ten(): void
    {
        self::assertSame(10, $this->app->make(MemberLoginHistoryLimits::class)->resolvedDisplayMax());
    }

    /** 会員 OFF では公開表示しない */
    public function test_is_visible_false_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '1']);

        self::assertFalse($this->app->make(MemberLoginHistoryLimits::class)->isVisibleOnPublicSite());
    }

    /** Chrome / Windows の UA から短いラベルを返す */
    public function test_client_summary_from_chrome_windows_ua(): void
    {
        $ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
            .'(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

        self::assertSame('Chrome / Windows', MemberLoginClientSummary::fromUserAgent($ua));
    }
}
