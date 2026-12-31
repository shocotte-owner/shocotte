<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理画面操作履歴一覧の filter / sort 契約 */
class AdminActivityListFilterTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->admin()->create(['name' => 'Activity Admin']));
    }

    /** 操作履歴一覧は description で action を部分一致検索する */
    public function test_activity_index_filters_by_description(): void
    {
        $match = ActivityLog::factory()->create(['action' => 'article.created']);
        ActivityLog::factory()->create(['action' => 'page.deleted']);

        $response = $this->getJson('/api/admin/activity?description=article')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** 操作履歴一覧は causer で user_id を絞り込む */
    public function test_activity_index_filters_by_causer(): void
    {
        $alice = User::factory()->admin()->create(['name' => 'Alice']);
        $bob = User::factory()->editor()->create(['name' => 'Bob']);
        $match = ActivityLog::factory()->create(['user_id' => $alice->id]);
        ActivityLog::factory()->create(['user_id' => $bob->id]);

        $response = $this->getJson('/api/admin/activity?causer='.$alice->id)->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** 操作履歴一覧は sort / dir で並び替える */
    public function test_activity_index_sorts_by_description_asc(): void
    {
        $alpha = ActivityLog::factory()->create(['action' => 'alpha.action']);
        $zulu = ActivityLog::factory()->create(['action' => 'zulu.action']);

        $response = $this->getJson('/api/admin/activity?sort=description&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $alphaPos = array_search($alpha->id, $ids, true);
        $zuluPos = array_search($zulu->id, $ids, true);

        $this->assertNotFalse($alphaPos);
        $this->assertNotFalse($zuluPos);
        $this->assertLessThan($zuluPos, $alphaPos);
    }

    /** 操作履歴一覧は createdAt と ID を同方向で新しい順／古い順に並び替える */
    public function test_activity_index_sorts_by_created_at_and_id(): void
    {
        $sameTime = now()->startOfSecond();
        $olderTime = ActivityLog::factory()->create(['created_at' => $sameTime->copy()->subMinute()]);
        $first = ActivityLog::factory()->create(['created_at' => $sameTime]);
        $second = ActivityLog::factory()->create(['created_at' => $sameTime]);

        $newestIds = collect(
            $this->getJson('/api/admin/activity?sort=createdAt&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $oldestIds = collect(
            $this->getJson('/api/admin/activity?sort=id&dir=asc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();

        $this->assertSame([$second->id, $first->id, $olderTime->id], $newestIds);
        $this->assertSame([$olderTime->id, $first->id, $second->id], $oldestIds);
    }

    /** 操作履歴一覧は不正 sort を既定順（created_at・ID 昇順）へ落とす */
    public function test_activity_index_ignores_invalid_sort(): void
    {
        $sameTime = now()->startOfSecond();
        $olderTime = ActivityLog::factory()->create(['created_at' => $sameTime->copy()->subMinute()]);
        $first = ActivityLog::factory()->create(['created_at' => $sameTime]);
        $second = ActivityLog::factory()->create(['created_at' => $sameTime]);

        $response = $this->getJson('/api/admin/activity?sort=bad_column')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$olderTime->id, $first->id, $second->id], $ids);
    }

    /** 実行者サジェストは q が空なら空配列 */
    public function test_activity_causers_empty_query_returns_no_rows(): void
    {
        User::factory()->admin()->create(['name' => '山田']);

        $this->getJson('/api/admin/activity/causers')
            ->assertOk()
            ->assertExactJson([]);
        $this->getJson('/api/admin/activity/causers?q=')
            ->assertOk()
            ->assertExactJson([]);
    }

    /** 実行者サジェストは名前の部分一致 */
    public function test_activity_causers_suggests_by_name(): void
    {
        $yamada = User::factory()->admin()->create(['name' => '山田']);
        $yamashita = User::factory()->editor()->create(['name' => '山下']);
        $sato = User::factory()->editor()->create(['name' => '佐藤']);

        $rows = collect(
            $this->getJson('/api/admin/activity/causers?q='.rawurlencode('山'))
                ->assertOk()
                ->json(),
        );
        $this->assertEqualsCanonicalizing(
            [
                ['id' => $yamada->id, 'name' => '山田'],
                ['id' => $yamashita->id, 'name' => '山下'],
            ],
            $rows->all(),
        );
        $this->assertFalse($rows->contains(fn (array $row): bool => $row['id'] === $sato->id));
    }

    /** 実行者サジェストは 20 件で打ち切る */
    public function test_activity_causers_caps_results(): void
    {
        for ($i = 0; $i < 21; $i++) {
            User::factory()->editor()->create(['name' => '山本'.str_pad((string) $i, 2, '0', STR_PAD_LEFT)]);
        }

        $this->getJson('/api/admin/activity/causers?q='.rawurlencode('山'))
            ->assertOk()
            ->assertJsonCount(20);
    }
}
