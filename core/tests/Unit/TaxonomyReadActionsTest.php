<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Taxonomy\Actions\ListAdminTaxonomyAction;
use App\Models\Category;
use App\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** タクソノミ読み取り Action */
class TaxonomyReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** カテゴリとタグは名前順でまとめて返す */
    public function test_list_admin_taxonomy_orders_by_name(): void
    {
        $zCategory = Category::factory()->create(['name' => 'Zebra']);
        $aCategory = Category::factory()->create(['name' => 'Alpha']);
        $zTag = Tag::factory()->create(['name' => 'Zebra']);
        $aTag = Tag::factory()->create(['name' => 'Alpha']);

        $result = app(ListAdminTaxonomyAction::class)->execute();

        $this->assertSame(
            [$aCategory->id, $zCategory->id],
            $result->categories->pluck('id')->all(),
        );
        $this->assertSame(
            [$aTag->id, $zTag->id],
            $result->tags->pluck('id')->all(),
        );
    }
}
