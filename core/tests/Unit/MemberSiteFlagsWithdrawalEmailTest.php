<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Policies\MemberSiteFlags;
use App\Enums\MemberWithdrawalEmailSettingKey;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 会員サイトフラグ（退会メール含む） */
final class MemberSiteFlagsWithdrawalEmailTest extends TestCase
{
    use RefreshDatabase;

    /** 既定は OFF */
    public function test_withdrawal_email_disabled_by_default(): void
    {
        $flags = $this->app->make(MemberSiteFlags::class);

        $this->assertFalse($flags->isWithdrawalEmailEnabled());
    }

    /** トグル ON かつ会員機能 ON なら true */
    public function test_withdrawal_email_enabled_when_flag_on(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $flags = $this->app->make(MemberSiteFlags::class);

        $this->assertTrue($flags->isWithdrawalEmailEnabled());
    }

    /** 会員機能 OFF ならトグル ON でも false */
    public function test_withdrawal_email_false_when_member_disabled(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => 'member_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $flags = $this->app->make(MemberSiteFlags::class);

        $this->assertFalse($flags->isWithdrawalEmailEnabled());
    }
}
