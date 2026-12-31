<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Contracts\AuthorizationGate;
use App\Domain\Setting\Policies\AdminTwoFactorSettingsPolicy;
use App\Enums\Ability;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** 全体の認証設定には本人属性と設定管理権限の両方を要求する */
final class AdminTwoFactorSettingsPolicyTest extends TestCase
{
    /**
     * @return iterable<string, array{bool, bool}>
     */
    public static function actors(): iterable
    {
        yield '通常ユーザ・権限なし' => [false, false];
        yield '通常ユーザ・権限あり' => [false, true];
        yield 'スーパーユーザ・権限なし' => [true, false];
        yield 'スーパーユーザ・権限あり' => [true, true];
    }

    /**
     * ロールの権限だけでは全体設定の変更を許可しない
     *
     * @param boolean $superuser スーパーユーザか
     * @param boolean $granted   設定管理権限があるか
     */
    #[DataProvider('actors')]
    public function test_both_superuser_and_settings_permission_are_required(bool $superuser, bool $granted): void
    {
        $actor = new User;
        $actor->forceFill(['is_superuser' => $superuser]);
        $gate = $this->createMock(AuthorizationGate::class);
        $gate->expects($superuser ? self::once() : self::never())
            ->method('can')->with($actor, Ability::SettingsManage->value)->willReturn($granted);
        if (! $superuser || ! $granted) {
            $this->expectException(AuthorizationException::class);
        }

        (new AdminTwoFactorSettingsPolicy($gate))->assertAllowed($actor);
    }
}
