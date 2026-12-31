<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Contracts\ModuleEnablement;
use App\Domain\Authorization\Dto\PermissionCatalogEntry;
use App\Domain\Authorization\Services\PermissionCatalogComposer;
use App\Enums\Ability;
use App\Support\ModuleRegistry;
use Tests\Support\ArrayModulePermissionCatalog;
use Tests\Support\FakeModuleEnablement;
use Tests\TestCase;

/**
 * 権限カタログ合成（Ability ∪ 有効モジュール）
 */
final class PermissionCatalogComposerTest extends TestCase
{
    /** 本体のみでは Ability と一致し ec 系は無い */
    public function test_compose_ability_only_has_no_ec_slugs(): void
    {
        $composer = $this->app->make(PermissionCatalogComposer::class);
        $slugs = $composer->slugValues();

        $this->assertSame(Ability::slugValues(), $slugs);
        foreach ($slugs as $slug) {
            $this->assertStringStartsNotWith('ec.', $slug);
        }
        foreach (Ability::cases() as $ability) {
            $this->assertStringStartsNotWith('ec.', $ability->value);
        }
    }

    /** 有効モジュールのカタログが合成に載る */
    public function test_compose_includes_enabled_module_catalog(): void
    {
        $this->bindModulesEnabled(['fixture']);
        $this->app->make(ModuleRegistry::class)->addPermissionCatalog(
            'fixture',
            new ArrayModulePermissionCatalog([
                new PermissionCatalogEntry('fixture.parent', null, 'Parent', 'p'),
                new PermissionCatalogEntry('fixture.child', 'fixture.parent', 'Child', 'c'),
            ]),
        );
        $this->app->forgetInstance(PermissionCatalogComposer::class);

        $composer = $this->app->make(PermissionCatalogComposer::class);
        $slugs = $composer->slugValues();

        $this->assertContains('fixture.parent', $slugs);
        $this->assertContains('fixture.child', $slugs);
        $this->assertSame('fixture.parent', $composer->parentSlugOf('fixture.child'));
        $this->assertNull($composer->parentSlugOf('fixture.parent'));
    }

    /** 無効モジュールのカタログは合成に出ない（否定） */
    public function test_compose_excludes_disabled_module_catalog(): void
    {
        $this->bindModulesEnabled([]);
        $this->app->make(ModuleRegistry::class)->addPermissionCatalog(
            'fixture',
            new ArrayModulePermissionCatalog([
                new PermissionCatalogEntry('fixture.parent', null, 'Parent', 'p'),
            ]),
        );
        $this->app->forgetInstance(PermissionCatalogComposer::class);

        $composer = $this->app->make(PermissionCatalogComposer::class);

        $this->assertNotContains('fixture.parent', $composer->slugValues());
        $this->assertFalse($composer->contains('fixture.parent'));
    }

    /**
     * @param  list<string> $enabled 有効とみなすキー
     */
    private function bindModulesEnabled(array $enabled): void
    {
        $this->app->instance(ModuleEnablement::class, new FakeModuleEnablement($enabled));
    }
}
