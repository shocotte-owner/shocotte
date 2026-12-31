<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Policies\PublicContentVisibility;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\Visibility;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * 公開コンテンツ可視性Policy
 */
final class PublicContentVisibilityTest extends TestCase
{
    /**
     * @return iterable<string, array{string, bool, bool}>
     */
    public static function memberCases(): iterable
    {
        yield 'member on authenticated' => ['1', true, true];
        yield 'member on guest' => ['1', false, false];
        yield 'member off authenticated' => ['0', true, false];
        yield 'member off guest' => ['0', false, false];
    }

    /**
     * 会員限定コンテンツの可視性を検証する
     *
     * @param  string  $memberEnabled 会員機能 ON/OFF 設定値
     * @param  boolean $authenticated 閲覧者がログイン済みか
     * @param  boolean $expected      閲覧可能かの期待値
     */
    #[DataProvider('memberCases')]
    public function test_member_only_visibility(
        string $memberEnabled,
        bool $authenticated,
        bool $expected,
    ): void {
        $policy = new PublicContentVisibility;
        $viewer = new PublicSiteViewer($authenticated);
        $settings = new SettingSnapshot(['member_enabled' => $memberEnabled]);

        self::assertSame($expected, $policy->canViewMemberOnly($viewer, $settings));
        self::assertSame(
            $expected,
            $policy->isVisible(Visibility::Member, $viewer, $settings),
        );
        self::assertTrue($policy->isVisible(Visibility::Public, $viewer, $settings));
    }
}
