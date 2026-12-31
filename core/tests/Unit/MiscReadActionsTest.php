<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Actions\PaginateAdminFormSubmissionsAction;
use App\Domain\FormBuilder\Dto\AdminFormSubmissionListCriteria;
use App\Domain\FormBuilder\Services\FormSubmissionReadService;
use App\Domain\Media\Actions\PaginateAdminMediaAction;
use App\Domain\Media\Dto\AdminMediaListCriteria;
use App\Domain\Setting\Actions\ListAdminSettingsAction;
use App\Domain\Setting\Actions\ListPublicSettingsAction;
use App\Domain\Setting\Services\SettingWriteService;
use App\Models\FormSubmission;
use App\Models\Media;
use App\Models\Setting;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Tests\TestCase;

/** ダッシュボード・設定・受信・メディア読み取り Action */
class MiscReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** 未読受信のみカウント */
    public function test_count_unread_form_submissions(): void
    {
        FormSubmission::factory()->create(['viewed_at' => null]);
        FormSubmission::factory()->create(['viewed_at' => now()]);

        $this->assertSame(
            1,
            $this->app->make(FormSubmissionReadService::class)->countUnread(),
        );
    }

    /** 受信一覧の既定順は ID 昇順
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_paginate_form_submissions_orders_by_id_asc(): void
    {
        $older = FormSubmission::factory()->create();
        $newer = FormSubmission::factory()->create();

        $ids = collect(
            $this->app->make(PaginateAdminFormSubmissionsAction::class)
                ->execute(new AdminFormSubmissionListCriteria(null, null, null))
                ->items(),
        )->pluck('id')->all();

        $this->assertSame([$older->id, $newer->id], $ids);
    }

    /** 受信一覧は formSlug 絞込を適用する */
    public function test_paginate_form_submissions_filters_by_form_slug(): void
    {
        $match = FormSubmission::factory()->create(['form_slug' => 'contact']);
        FormSubmission::factory()->create(['form_slug' => 'estimate']);

        $criteria = new AdminFormSubmissionListCriteria('contact', null, null);
        $ids = collect(
            $this->app->make(PaginateAdminFormSubmissionsAction::class)
                ->execute($criteria)
                ->items(),
        )->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** public_visible の設定だけ返す */
    public function test_list_public_settings_filters_visibility(): void
    {
        Setting::query()->create(['key' => 'test_public_key', 'value' => 'visible', 'public_visible' => true]);
        Setting::query()->create(['key' => 'test_secret_key', 'value' => 'hidden', 'public_visible' => false]);

        $request = Request::create('/api/settings', 'GET');
        $this->app->instance('request', $request);
        $settings = $this->app->make(ListPublicSettingsAction::class)->execute($request);

        $this->assertArrayNotHasKey('test_public_key', $settings);
        $this->assertArrayNotHasKey('test_secret_key', $settings);
    }

    /** 登録済み設定のみ key 順で返す
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_list_all_settings_orders_by_key(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Setting::query()->create(['key' => 'orphan_test_key', 'value' => 'x', 'public_visible' => false]);

        $keys = $this->app->make(ListAdminSettingsAction::class)->execute()->pluck('key')->all();

        $this->assertSame($keys, collect($keys)->sort()->values()->all());
        $this->assertNotContains('orphan_test_key', $keys);
    }

    /** メディア一覧は作成日時の新しい順 */
    public function test_paginate_media_orders_by_created_at_desc(): void
    {
        $older = Media::factory()->create(['created_at' => now()->subDay()]);
        $newer = Media::factory()->create(['created_at' => now()]);

        $ids = collect($this->paginateMedia(AdminMediaListCriteria::empty())->items())->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $ids);
    }

    /** メディア一覧は q で original_name を部分一致検索する */
    public function test_paginate_media_filters_by_q(): void
    {
        $match = Media::factory()->create(['original_name' => 'hero-banner.jpg']);
        Media::factory()->create(['original_name' => 'other.pdf']);

        $ids = collect($this->paginateMedia(new AdminMediaListCriteria(q: 'hero', mime: null))->items())
            ->pluck('id')
            ->all();

        $this->assertSame([$match->id], $ids);
    }

    /** メディア一覧は mime プレフィックスで絞込する */
    public function test_paginate_media_filters_by_mime(): void
    {
        $image = Media::factory()->create(['mime_type' => 'image/jpeg']);
        Media::factory()->create(['mime_type' => 'application/pdf']);

        $ids = collect($this->paginateMedia(new AdminMediaListCriteria(q: null, mime: 'image/'))->items())
            ->pluck('id')
            ->all();

        $this->assertSame([$image->id], $ids);
    }

    /** メディア一覧は sort / dir で並び替える */
    public function test_paginate_media_sorts_by_size_asc(): void
    {
        $small = Media::factory()->create(['size' => 100]);
        $large = Media::factory()->create(['size' => 9000]);

        $ids = collect($this->paginateMedia(
            new AdminMediaListCriteria(q: null, mime: null, sort: 'size', dir: 'asc'),
        )->items())->pluck('id')->all();

        $this->assertSame([$small->id, $large->id], $ids);
    }

    /** メディア一覧は不正 sort を created_at desc にフォールバックする */
    public function test_paginate_media_ignores_invalid_sort(): void
    {
        $older = Media::factory()->create(['created_at' => now()->subDay()]);
        $newer = Media::factory()->create(['created_at' => now()]);

        $ids = collect($this->paginateMedia(
            new AdminMediaListCriteria(q: null, mime: null, sort: 'invalid_column'),
        )->items())->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $ids);
    }

    /**
     * @param  AdminMediaListCriteria $criteria 一覧条件
     * @return LengthAwarePaginator<int, array<string, mixed>>
     */
    private function paginateMedia(AdminMediaListCriteria $criteria): LengthAwarePaginator
    {
        return app(PaginateAdminMediaAction::class)->execute($criteria);
    }
}
