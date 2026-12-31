<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminTwoFactorEnvironment;
use Tests\TestCase;

/**
 * スーパーユーザ省略フラグは true と 1 以外を受け付けない
 */
final class AdminTwoFactorEnvironmentTest extends TestCase
{
    /** 明示的な true だけが省略になる */
    public function test_only_explicit_true_enables_the_bypass(): void
    {
        self::assertTrue(AdminTwoFactorEnvironment::boolFromRaw(true));
        self::assertTrue(AdminTwoFactorEnvironment::boolFromRaw(1));
        self::assertTrue(AdminTwoFactorEnvironment::boolFromRaw('true'));
        self::assertTrue(AdminTwoFactorEnvironment::boolFromRaw(' TRUE '));
        self::assertTrue(AdminTwoFactorEnvironment::boolFromRaw('1'));
    }

    /** false、空、未知の文字列では省略しない */
    public function test_other_values_do_not_enable_the_bypass(): void
    {
        foreach ([false, 0, 'false', '0', '', 'yes', 'on', null, 2] as $raw) {
            self::assertFalse(
                AdminTwoFactorEnvironment::boolFromRaw($raw),
                'bypass must stay off for '.var_export($raw, true),
            );
        }
    }

    /** 未設定の config は省略しない */
    public function test_config_defaults_to_disabled_bypass(): void
    {
        self::assertFalse(app(AdminTwoFactorEnvironment::class)->superuserDisabled());
    }
}
