<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\FormSubmission;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理画面フォーム受信一覧の filter / sort 契約 */
class AdminFormSubmissionListFilterTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->admin()->create());
    }

    /** フォーム受信一覧は formSlug で form_slug を絞り込む */
    public function test_form_submissions_index_filters_by_form_slug(): void
    {
        $match = FormSubmission::factory()->create(['form_slug' => 'contact']);
        FormSubmission::factory()->create(['form_slug' => 'estimate']);

        $response = $this->getJson('/api/admin/form-submissions?formSlug=contact')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** フォーム受信一覧は sort / dir で並び替える */
    public function test_form_submissions_index_sorts_by_form_slug_asc(): void
    {
        $alpha = FormSubmission::factory()->create(['form_slug' => 'alpha-form']);
        $zulu = FormSubmission::factory()->create(['form_slug' => 'zulu-form']);

        $response = $this->getJson('/api/admin/form-submissions?sort=formSlug&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $alphaPos = array_search($alpha->id, $ids, true);
        $zuluPos = array_search($zulu->id, $ids, true);

        $this->assertNotFalse($alphaPos);
        $this->assertNotFalse($zuluPos);
        $this->assertLessThan($zuluPos, $alphaPos);
    }

    /** フォーム受信一覧は ID で新しい順／古い順に並び替える */
    public function test_form_submissions_index_sorts_by_id(): void
    {
        $older = FormSubmission::factory()->create();
        $newer = FormSubmission::factory()->create();

        $newestIds = collect(
            $this->getJson('/api/admin/form-submissions?sort=id&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $oldestIds = collect(
            $this->getJson('/api/admin/form-submissions?sort=id&dir=asc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $newestIds);
        $this->assertSame([$older->id, $newer->id], $oldestIds);
    }

    /** フォーム受信一覧は不正 sort を既定順（ID 昇順）へ落とす */
    public function test_form_submissions_index_ignores_invalid_sort(): void
    {
        $older = FormSubmission::factory()->create();
        $newer = FormSubmission::factory()->create();

        $response = $this->getJson('/api/admin/form-submissions?sort=bad_column')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$older->id, $newer->id], $ids);
    }

    /** フォーム slug 候補は page_type=form の slug / title を返す */
    public function test_form_submissions_form_slugs_returns_form_pages(): void
    {
        $contact = Page::factory()->create([
            'page_type' => 'form',
            'title' => ['ja' => 'Contact'],
            'slug' => 'contact',
        ]);
        Page::factory()->create([
            'page_type' => 'normal',
            'title' => ['ja' => 'About'],
            'slug' => 'about',
        ]);

        $response = $this->getJson('/api/admin/form-submissions/form-slugs')->assertOk();

        $this->assertSame(
            [
                ['slug' => $contact->slug, 'title' => 'Contact'],
            ],
            $response->json(),
        );
    }
}
