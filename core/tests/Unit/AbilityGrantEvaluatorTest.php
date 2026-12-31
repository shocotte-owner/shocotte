<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Dto\PermissionCatalogEntry;
use App\Domain\Authorization\Services\AbilityGrantEvaluator;
use App\Enums\Ability;
use App\Support\ModuleRegistry;
use Tests\Support\ArrayModulePermissionCatalog;
use Tests\TestCase;

/**
 * 親必須の ability 解釈（合成カタログ）
 */
final class AbilityGrantEvaluatorTest extends TestCase
{
    private AbilityGrantEvaluator $evaluator;

    private ModuleRegistry $registry;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->registry = $this->app->make(ModuleRegistry::class);
        $this->evaluator = $this->app->make(AbilityGrantEvaluator::class);
    }

    /** 親のみではサブを行使できない（否定） */
    public function test_parent_alone_does_not_allow_sub(): void
    {
        $granted = [Ability::UsersManage->value];

        $this->assertTrue($this->evaluator->allows($granted, Ability::UsersManage->value));
        $this->assertFalse($this->evaluator->allows($granted, Ability::UsersCreate->value));
        $this->assertSame([Ability::UsersManage->value], $this->evaluator->effective($granted));
    }

    /** サブのみ（親なし）は不可（否定） */
    public function test_orphan_sub_is_not_effective(): void
    {
        $granted = [Ability::UsersCreate->value, Ability::UsersDelete->value];

        $this->assertFalse($this->evaluator->allows($granted, Ability::UsersCreate->value));
        $this->assertFalse($this->evaluator->allows($granted, Ability::UsersDelete->value));
        $this->assertSame([], $this->evaluator->effective($granted));
    }

    /** 親＋サブならサブを行使できる */
    public function test_parent_and_sub_allow_sub(): void
    {
        $granted = [
            Ability::UsersManage->value,
            Ability::UsersCreate->value,
            Ability::UsersUpdate->value,
        ];

        $this->assertTrue($this->evaluator->allows($granted, Ability::UsersCreate->value));
        $this->assertTrue($this->evaluator->allows($granted, Ability::UsersUpdate->value));
        $this->assertFalse($this->evaluator->allows($granted, Ability::UsersDelete->value));
        $this->assertSame(
            [
                Ability::UsersManage->value,
                Ability::UsersCreate->value,
                Ability::UsersUpdate->value,
            ],
            $this->evaluator->effective($granted),
        );
    }

    /** カタログ外の slug は親必須の対象外（そのまま通す） */
    public function test_unknown_slug_passes_without_parent_rule(): void
    {
        $granted = ['custom.ops'];

        $this->assertTrue($this->evaluator->allows($granted, 'custom.ops'));
        $this->assertSame(['custom.ops'], $this->evaluator->effective($granted));
    }

    /** モジュールカタログのサブは親必須 */
    public function test_module_catalog_sub_requires_parent(): void
    {
        $this->registry->addPermissionCatalog(
            'fixture',
            new ArrayModulePermissionCatalog([
                new PermissionCatalogEntry('fixture.parent', null, 'Parent', 'p'),
                new PermissionCatalogEntry('fixture.child', 'fixture.parent', 'Child', 'c'),
            ]),
        );

        $this->assertFalse(
            $this->evaluator->allows(['fixture.child'], 'fixture.child'),
        );
        $this->assertTrue(
            $this->evaluator->allows(
                ['fixture.parent', 'fixture.child'],
                'fixture.child',
            ),
        );
    }
}
