<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Policies\MemberPasswordPolicy;
use App\Domain\Member\Policies\MemberPasswordPolicyFactory;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberPasswordSettingKey;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** {@see MemberPasswordPolicy} の検証ロジック */
final class MemberPasswordPolicyTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 最小桁数未満は違反メッセージを返す */
    public function test_validation_fails_when_shorter_than_min_length(): void
    {
        $policy = new MemberPasswordPolicy(8, false, false, false);

        $failures = $policy->validationFailuresForPlainPassword('short');

        self::assertCount(1, $failures);
        self::assertStringContainsString('8', $failures[0]);
    }

    /** 英字必須で英字なしは違反 */
    public function test_validation_fails_when_letter_required_but_missing(): void
    {
        $policy = new MemberPasswordPolicy(6, true, false, false);

        $failures = $policy->validationFailuresForPlainPassword('123456');

        self::assertContains(__('public.member_password.needs_letter'), $failures);
    }

    /** 数字必須で数字なしは違反 */
    public function test_validation_fails_when_number_required_but_missing(): void
    {
        $policy = new MemberPasswordPolicy(6, false, true, false);

        $failures = $policy->validationFailuresForPlainPassword('abcdef');

        self::assertContains(__('public.member_password.needs_number'), $failures);
    }

    /** 記号必須で記号なしは違反 */
    public function test_validation_fails_when_symbol_required_but_missing(): void
    {
        $policy = new MemberPasswordPolicy(6, false, false, true);

        $failures = $policy->validationFailuresForPlainPassword('abcdef');

        self::assertContains(__('public.member_password.needs_symbol'), $failures);
    }

    /** 記号集合に含まれる文字は合格 */
    public function test_validation_passes_with_ascii_symbol(): void
    {
        $policy = new MemberPasswordPolicy(6, false, false, true);

        $failures = $policy->validationFailuresForPlainPassword('abc!def');

        self::assertSame([], $failures);
    }

    /** 3 トグル OFF かつ桁数満たせば合格（tier 1 相当） */
    public function test_validation_passes_length_only_policy(): void
    {
        $policy = new MemberPasswordPolicy(6, false, false, false);

        self::assertSame([], $policy->validationFailuresForPlainPassword('abcdef'));
    }

    /** fromSettings は min を 6 未満からクランプする */
    public function test_from_settings_clamps_min_length_below_floor(): void
    {
        Setting::query()->where('key', MemberPasswordSettingKey::MinLength->value)->update(['value' => '3']);

        $policy = $this->app->make(MemberPasswordPolicyFactory::class)->current();

        self::assertSame(6, $policy->minLength());
    }

    /** fromSettings は min を 128 超からクランプする */
    public function test_from_settings_clamps_min_length_above_ceiling(): void
    {
        Setting::query()->where('key', MemberPasswordSettingKey::MinLength->value)->update(['value' => '200']);

        $policy = $this->app->make(MemberPasswordPolicyFactory::class)->current();

        self::assertSame(128, $policy->minLength());
    }

    /** 管理保存: min が範囲外ならエラー */
    public function test_validate_admin_settings_rejects_out_of_range_min_length(): void
    {
        $errors = MemberPasswordPolicy::validateAdminSettings([
            MemberPasswordSettingKey::MinLength->value => '5',
        ]);

        self::assertArrayHasKey(MemberPasswordSettingKey::MinLength->value, $errors);
    }

    /** 管理保存: フラグは 0/1 のみ */
    public function test_validate_admin_settings_rejects_invalid_flag(): void
    {
        $errors = MemberPasswordPolicy::validateAdminSettings([
            MemberPasswordSettingKey::RequireSymbol->value => '2',
        ]);

        self::assertArrayHasKey(MemberPasswordSettingKey::RequireSymbol->value, $errors);
    }
}
