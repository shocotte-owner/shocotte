<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Actions\ListAdminMemberLoginHistoryAction;
use App\Domain\Member\Actions\ListMemberLoginHistoryAction;
use App\Domain\Member\Exceptions\MemberNotFound;
use App\Domain\Member\Services\MemberLoginHistoryReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberLoginHistorySettingKey;
use App\Enums\RoleSlug;
use App\Models\MemberLoginHistory;
use App\Models\Setting;
use App\Models\User;
use App\Support\AdminListPerPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/**
 * 会員ログイン履歴のActionとService境界
 */
final class MemberLoginHistoryReadServiceTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '1']);
    }

    /** ActionからServiceを経由して検索結果を取得する */
    public function test_action_returns_filtered_history_via_read_service(): void
    {
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::parse('2026-07-10 12:00:00'),
            'client_summary' => 'Chrome / Windows',
            'connection_summary' => '203.0.113.10',
        ]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::parse('2026-07-11 12:00:00'),
            'client_summary' => 'Safari / macOS',
            'connection_summary' => '198.51.100.10',
        ]);

        $action = new ListAdminMemberLoginHistoryAction(
            $this->app->make(MemberLoginHistoryReadService::class),
        );
        $result = $action->execute($member, 'Chrome', AdminListPerPage::default());

        self::assertSame(1, $result->total());
        self::assertSame('Chrome / Windows', $result->items()[0]->client_summary);
    }

    /** Actionは会員以外をService実行前に拒否する */
    public function test_action_rejects_backend_user(): void
    {
        $action = new ListAdminMemberLoginHistoryAction(
            $this->app->make(MemberLoginHistoryReadService::class),
        );

        $this->expectException(MemberNotFound::class);

        $action->execute(User::factory()->editor()->create(), null);
    }

    /** 公開ActionはServiceを経由して表示上限まで返す */
    public function test_member_action_returns_display_limit_via_read_service(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::DisplayMax->value)
            ->update(['value' => '2']);
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        for ($i = 0; $i < 3; $i++) {
            MemberLoginHistory::query()->create([
                'user_id' => $member->id,
                'logged_in_at' => Carbon::parse('2026-07-10 12:00:00')->addMinutes($i),
                'client_summary' => "client-{$i}",
                'connection_summary' => '203.0.113.10',
            ]);
        }

        $action = new ListMemberLoginHistoryAction(
            $this->app->make(MemberLoginHistoryReadService::class),
        );
        $result = $action->execute($member);

        self::assertCount(2, $result);
        self::assertSame('client-2', $result->first()?->client_summary);
    }

    /** 公開Actionは表示OFF時に空Collectionを返す */
    public function test_member_action_returns_empty_when_history_is_hidden(): void
    {
        Setting::query()->where('key', MemberLoginHistorySettingKey::Enabled->value)
            ->update(['value' => '0']);
        $member = User::factory()->create(['role' => RoleSlug::Customer->value]);
        MemberLoginHistory::query()->create([
            'user_id' => $member->id,
            'logged_in_at' => Carbon::now(),
            'client_summary' => 'Chrome',
            'connection_summary' => '203.0.113.10',
        ]);

        $action = new ListMemberLoginHistoryAction(
            $this->app->make(MemberLoginHistoryReadService::class),
        );

        self::assertTrue($action->execute($member)->isEmpty());
    }
}
