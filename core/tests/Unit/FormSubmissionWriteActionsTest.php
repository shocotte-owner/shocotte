<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Actions\MarkFormSubmissionViewedAction;
use App\Domain\FormBuilder\Services\FormSubmissionWriteService;
use App\Models\FormSubmission;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** フォーム受信書き込み Action */
class FormSubmissionWriteActionsTest extends TestCase
{
    use RefreshDatabase;

    private FormSubmissionWriteService $write;

    private MarkFormSubmissionViewedAction $markViewed;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->write = $this->app->make(FormSubmissionWriteService::class);
        $this->markViewed = $this->app->make(MarkFormSubmissionViewedAction::class);
    }

    /** payload / labels を保存する */
    public function test_create_persists_submission(): void
    {
        $submission = $this->write->create(
            'contact',
            ['name' => 'Alice', 'message' => 'Hello'],
            ['name' => 'お名前'],
        );

        $this->assertDatabaseHas('form_submissions', [
            'id' => $submission->id,
            'form_slug' => 'contact',
        ]);
        $this->assertSame(['name' => 'Alice', 'message' => 'Hello'], $submission->payload);
        $this->assertSame(['name' => 'お名前'], $submission->labels);
    }

    /** 空 labels は null として保存する */
    public function test_create_stores_null_when_labels_empty(): void
    {
        $submission = $this->write->create('contact', ['name' => 'Bob'], []);

        $this->assertNull($submission->labels);
    }

    /** 未読のみ viewed_at を打刻する */
    public function test_mark_viewed_sets_timestamp_once(): void
    {
        $submission = FormSubmission::factory()->create(['viewed_at' => null]);

        $first = $this->markViewed->execute($submission);
        $this->assertNotNull($first->viewed_at);
        $original = $first->viewed_at;

        $second = $this->markViewed->execute($first->fresh());
        $this->assertTrue($original->equalTo($second->viewed_at));
    }
}
