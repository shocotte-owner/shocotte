<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Page\Actions\CreatePageAction;
use App\Domain\Page\Actions\DeletePageAction;
use App\Domain\Page\Actions\UpdatePageAction;
use App\Models\Page;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Throwable;

/** 固定ページ書き込み Action */
class AdminPageActionsTest extends TestCase
{
    use RefreshDatabase;

    private CreatePageAction $create;

    private UpdatePageAction $update;

    private DeletePageAction $delete;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->create = $this->app->make(CreatePageAction::class);
        $this->update = $this->app->make(UpdatePageAction::class);
        $this->delete = $this->app->make(DeletePageAction::class);
    }

    /** 検証済み属性でページを作成する */
    public function test_create_persists_page(): void
    {
        $attrs = Page::factory()->make()->only([
            'title', 'slug', 'body', 'page_type', 'status', 'visibility', 'published_at',
        ]);
        $actor = User::factory()->admin()->create();

        $result = $this->create->execute($attrs, $actor->id);

        $this->assertDatabaseHas('pages', ['id' => $result->page->id, 'slug' => $attrs['slug']]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'page.created',
            'subject_id' => $result->page->id,
        ]);
    }

    /** 作成結果は正規化済みフォームパーツを含む */
    public function test_create_returns_normalized_form_parts(): void
    {
        $attrs = array_merge(
            Page::factory()->make()->only([
                'title', 'slug', 'body', 'page_type', 'status', 'visibility', 'published_at',
            ]),
            [
                'page_type' => 'form',
                'form_parts' => [[
                    'fieldKey' => 'email',
                    'partType' => 'email',
                    'label' => 'メール',
                    'required' => true,
                ]],
            ],
        );
        $actor = User::factory()->admin()->create();

        $result = $this->create->execute($attrs, $actor->id);

        $this->assertTrue($result->hasFormParts);
        $this->assertSame('email', $result->formParts[0]['fieldKey'] ?? null);
        $this->assertSame('input_email', $result->formParts[0]['partType'] ?? null);
    }

    /** HTTP を経なくても ui.* ラベルを翻訳して永続化する */
    public function test_create_resolves_baked_i18n_labels_without_http(): void
    {
        app()->setLocale('ja');
        $attrs = array_merge(
            Page::factory()->make()->only([
                'title', 'slug', 'body', 'page_type', 'status', 'visibility', 'published_at',
            ]),
            [
                'page_type' => 'form',
                'form_parts' => [[
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'ui.formParts.defaults.name',
                    'required' => true,
                ]],
            ],
        );
        $actor = User::factory()->admin()->create();

        $result = $this->create->execute($attrs, $actor->id);

        $this->assertSame(['ja' => 'お名前'], $result->page->form_parts[0]['label'] ?? null);
        $this->assertSame(
            ['ja' => 'お名前'],
            Page::query()->findOrFail($result->page->id)->form_parts[0]['label'] ?? null,
        );
    }

    /** 更新も HTTP なしで ui.* ラベルを翻訳する */
    public function test_update_resolves_baked_i18n_labels_without_http(): void
    {
        app()->setLocale('ja');
        $page = Page::factory()->create(['page_type' => 'form']);
        $actor = User::factory()->admin()->create();

        $result = $this->update->execute(
            $page,
            [
                'title' => $page->title,
                'slug' => $page->slug,
                'page_type' => 'form',
                'updated_at' => ContentOptimisticLock::toWire($page->updated_at),
                'form_parts' => [[
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'ui.formParts.defaults.name',
                    'required' => true,
                ]],
            ],
            $actor->id,
        );

        $this->assertSame(['ja' => 'お名前'], $result->page->form_parts[0]['label'] ?? null);
    }

    /** 属性を更新して返す
     *
     * @throws Throwable ページ更新に失敗した場合
     */
    public function test_update_changes_attributes(): void
    {
        $page = Page::factory()->create(['title' => ['ja' => 'Before']]);
        $actor = User::factory()->admin()->create();

        $result = $this->update->execute(
            $page,
            [
                'title' => 'After',
                'updated_at' => ContentOptimisticLock::toWire($page->updated_at),
            ],
            $actor->id,
        );

        $result->page->refresh();
        $this->assertSame(['ja' => 'After'], $result->page->title);
        $this->assertSame('After', $result->page->title['ja']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'page.updated',
            'subject_id' => $page->id,
        ]);
    }

    /** 削除でレコードが消える
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_delete_removes_page(): void
    {
        $page = Page::factory()->create();
        $actor = User::factory()->admin()->create();

        $this->delete->execute($page, $actor->id);

        $this->assertDatabaseMissing('pages', ['id' => $page->id]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'page.deleted',
            'subject_id' => $page->id,
        ]);
    }
}
