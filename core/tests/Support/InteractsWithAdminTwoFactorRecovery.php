<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

/** 実際の Cookie ログインから他者リセットと復旧を準備する */
trait InteractsWithAdminTwoFactorRecovery
{
    /**
     * @param string $method 全体方式
     * @return array{User, User, string}
     */
    protected function resetUser(string $method = 'totp'): array
    {
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_enabled'], ['value' => '1']);
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_method'], ['value' => $method]);
        $owner = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create();
        $this->postJson('/api/admin/login', ['email' => $owner->email, 'password' => 'password'])->assertOk()->assertJsonPath('status', 'authenticated');
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk()->assertJsonPath('status', 'reauthenticated');
        $code = $this->postJson('/api/admin/users/'.$target->id.'/two-factor/reset', ['reason' => 'Verified identity after device loss'])->assertOk()->json('recoveryCode');

        return [$owner, $target, $code];
    }

    /**
     * @param User $target ログインするユーザー
     */
    protected function recoveryPasswordLogin(User $target): void
    {
        if (Auth::guard('web')->check()) {
            $this->postJson('/api/auth/logout')->assertOk();
        } else {
            $this->postJson('/api/admin/login/challenge/cancel')->assertNoContent();
        }
        $this->app['auth']->forgetGuards();
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/login', ['email' => $target->email, 'password' => 'password'])->assertOk();
        $this->keepRecoveryBrowser();
    }

    /** 再生成された Cookie を継続する */
    protected function keepRecoveryBrowser(): void
    {
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }
}
