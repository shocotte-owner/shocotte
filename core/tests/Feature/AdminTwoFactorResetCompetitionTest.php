<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Actions\RecoverAdminLoginAction;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Services\AdminTwoFactorResetService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Tests\Support\InteractsWithAdminTwoFactorRecovery;
use Tests\TestCase;

/** 同じユーザーの二つの復旧要求とリセットの確定順を検証する */
final class AdminTwoFactorResetCompetitionTest extends TestCase
{
    use InteractsWithAdminTwoFactorRecovery;
    use RefreshDatabase;

    /** 固定時刻と同じブラウザーを準備する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        session()->start();
        $this->keepRecoveryBrowser();
        Notification::fake();
    }

    /** 同じコードに対する二つのパスワード確認済み要求は両方成功できない */
    public function test_two_pending_requests_cannot_consume_the_same_recovery(): void
    {
        [, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        $first = AdminAuthChallenge::query()->findOrFail(session(AdminLoginChallengeState::SESSION_KEY));
        $second = $first->replicate();
        $second->session_id = 'second-browser';
        $second->save();
        $action = app(RecoverAdminLoginAction::class);
        self::assertSame(AdminLoginOutcome::AdditionalAuthRequired, $action->execute($first->id, $first->session_id, $code, '127.0.0.1')->outcome);
        self::assertSame(AdminLoginOutcome::ChallengeNotFound, $action->execute($second->id, 'second-browser', $code, '127.0.0.1')->outcome);
        self::assertNotNull($second->fresh()->consumed_at);
        self::assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.recovery_used')->count());
        $this->assertGuest('web');
    }

    /** 復旧前の再リセットは旧コードとパスワード確認済み要求を無効にする */
    public function test_reset_committed_first_invalidates_old_recovery_and_login(): void
    {
        [$owner, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        $first = AdminAuthChallenge::query()->findOrFail(session(AdminLoginChallengeState::SESSION_KEY));
        $replacement = $this->replaceRecovery($owner, $target);
        self::assertNotSame($code, $replacement);
        self::assertSame(AdminLoginOutcome::ChallengeNotFound, app(RecoverAdminLoginAction::class)->execute($first->id, $first->session_id, $code, '127.0.0.1')->outcome);
        $this->postJson('/api/admin/login', ['email' => $target->email, 'password' => 'password'])->assertOk();
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnprocessable();
        $this->postJson('/api/admin/login/recovery', ['code' => $replacement])->assertOk()->assertJsonPath('next', 'startEnrollment');
    }

    /** 復旧後の再登録中にリセットされた場合も準備中の鍵でログインできない */
    public function test_reset_after_recovery_consumption_invalidates_staged_enrollment(): void
    {
        [$owner, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertOk();
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->keepRecoveryBrowser();
        $this->replaceRecovery($owner, $target);
        $this->postJson('/api/admin/login/enrollment/acknowledge')->assertUnauthorized();
        self::assertSame(0, AdminAuthChallenge::query()->where('user_id', $target->id)->whereNotNull('pending_secret')->count());
        $this->assertGuest('web');
    }

    /**
     * ロック後のリセット処理を別要求の確定として挿入する
     *
     * @param User $owner  操作者
     * @param User $target 対象
     */
    private function replaceRecovery(User $owner, User $target): string
    {
        return DB::transaction(function () use ($owner, $target): string {
            $proof = AdminAuthChallenge::query()->create(['user_id' => $owner->id, 'type' => AdminAuthChallengeType::SecurityReauth, 'verified_at' => now(), 'expires_at' => now()->addMinute()]);
            $result = app(AdminTwoFactorResetService::class)->reset($target, $owner, $proof, 'Second verified reset', '127.0.0.1');

            return $result['recoveryCode'];
        });
    }
}
