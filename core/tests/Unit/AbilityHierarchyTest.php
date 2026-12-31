<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\Ability;
use PHPUnit\Framework\TestCase;

/**
 * Ability の親／サブ語彙（親必須の列挙契約）
 */
final class AbilityHierarchyTest extends TestCase
{
    /** users.* サブの親は users.manage */
    public function test_users_subs_parent_is_users_manage(): void
    {
        foreach ([Ability::UsersCreate, Ability::UsersUpdate, Ability::UsersDelete] as $sub) {
            $this->assertTrue($sub->isSub());
            $this->assertFalse($sub->isParent());
            $this->assertSame(Ability::UsersManage, $sub->parent());
        }

        $this->assertSame(
            [Ability::UsersCreate, Ability::UsersUpdate, Ability::UsersDelete],
            Ability::childrenOf(Ability::UsersManage),
        );
    }

    /** 既存の領域 Ability は親（サブではない） */
    public function test_domain_abilities_are_parents(): void
    {
        foreach ([
            Ability::ArticlesManage,
            Ability::PagesManage,
            Ability::TopManage,
            Ability::MediaManage,
            Ability::TaxonomyManage,
            Ability::UsersManage,
            Ability::SettingsManage,
            Ability::AuditView,
            Ability::InboxView,
        ] as $parent) {
            $this->assertTrue($parent->isParent());
            $this->assertFalse($parent->isSub());
            $this->assertNull($parent->parent());
        }
    }

    /** サブは必ず親を持ち、親は cases に存在する（孤児禁止） */
    public function test_every_sub_has_defined_parent(): void
    {
        foreach (Ability::subs() as $sub) {
            $parent = $sub->parent();
            $this->assertNotNull($parent);
            $this->assertContains($parent, Ability::cases());
            $this->assertTrue($parent->isParent());
        }
    }

    /** parents / subs の直和が cases と一致し、重複しない */
    public function test_parents_and_subs_partition_all_cases(): void
    {
        $parents = Ability::parents();
        $subs = Ability::subs();

        $this->assertSame(count(Ability::cases()), count($parents) + count($subs));
        $this->assertSame(
            [],
            array_values(array_intersect(
                array_map(static fn (Ability $a): string => $a->value, $parents),
                array_map(static fn (Ability $a): string => $a->value, $subs),
            )),
        );
    }

    /** editorSet に users サブや運用親を混ぜない（否定） */
    public function test_editor_set_excludes_users_subs_and_ops_parents(): void
    {
        $editor = Ability::editorSet();

        foreach (Ability::childrenOf(Ability::UsersManage) as $sub) {
            $this->assertNotContains($sub, $editor);
        }

        foreach ([
            Ability::UsersManage,
            Ability::SettingsManage,
            Ability::AuditView,
            Ability::InboxView,
        ] as $ops) {
            $this->assertNotContains($ops, $editor);
        }

        foreach ($editor as $ability) {
            $this->assertTrue($ability->isParent());
        }
    }

    /** slugValues は親＋サブの全件 */
    public function test_slug_values_include_parent_and_users_subs(): void
    {
        $slugs = Ability::slugValues();

        $this->assertContains(Ability::UsersManage->value, $slugs);
        $this->assertContains(Ability::UsersCreate->value, $slugs);
        $this->assertContains(Ability::UsersUpdate->value, $slugs);
        $this->assertContains(Ability::UsersDelete->value, $slugs);
        $this->assertSame(count(Ability::cases()), count($slugs));
    }
}
