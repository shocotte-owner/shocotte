<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Contracts\AuthorizationGate;
use App\Domain\Authorization\Policies\AdminTwoFactorResetPolicy;
use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Tests\TestCase;

/** 他者リセットの本人属性・対象・更新権限の境界 */
final class AdminTwoFactorResetPolicyTest extends TestCase
{
    /** 更新権限だけや管理者ロールだけではスーパーユーザに代われない */
    public function test_requires_superuser_and_update_permission(): void
    {
        $gate = $this->createMock(AuthorizationGate::class);
        $gate->method('can')->willReturn(false);
        $actor = $this->user(1, true, 'admin');
        $target = $this->user(2, false, 'editor');
        self::assertFalse((new AdminTwoFactorResetPolicy($gate))->allows($actor, $target));
        $gate = $this->createMock(AuthorizationGate::class);
        $gate->method('can')->willReturn(true);
        $policy = new AdminTwoFactorResetPolicy($gate);
        self::assertTrue($policy->allows($actor, $target));
        $actor->is_superuser = false;
        self::assertFalse($policy->allows($actor, $target));
    }

    /** 自分・会員・スーパーユーザ・削除済みを対象にできず、停止は解除しない */
    public function test_target_restrictions_and_disabled_user(): void
    {
        $gate = $this->createMock(AuthorizationGate::class);
        $gate->method('can')->willReturn(true);
        $policy = new AdminTwoFactorResetPolicy($gate);
        $actor = $this->user(1, true, 'admin');
        foreach ([$actor, $this->user(2, true, 'admin'), $this->user(3, false, 'customer')] as $target) {
            self::assertFalse($policy->allows($actor, $target));
        }
        $target = $this->user(4, false, 'editor');
        $target->login_disabled = true;
        self::assertTrue($policy->allows($actor, $target));
        $target->deleted_at = now();
        $this->expectException(AuthorizationException::class);
        $policy->assertAllowed($actor, $target);
    }

    /**
     * @param integer $id        ユーザー ID
     * @param boolean $superuser 本人属性
     * @param string  $slug      ロール
     */
    private function user(int $id, bool $superuser, string $slug): User
    {
        $user = new User;
        $user->forceFill(['id' => $id, 'is_superuser' => $superuser, 'login_disabled' => false]);
        $user->setRelation('assignedRole', new Role(['slug' => $slug]));

        return $user;
    }
}
