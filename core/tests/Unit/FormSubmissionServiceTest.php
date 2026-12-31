<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\FormBuilder\Actions\SubmitPublicFormAction;
use App\Domain\FormBuilder\Dto\SubmitPublicFormInput;
use App\Domain\FormBuilder\Exceptions\InvalidFormSubmission;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Enums\Visibility;
use App\Mail\FormSubmissionConfirmationMail;
use App\Models\FormSubmission;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Tests\TestCase;
use Throwable;

/** フォーム送信 Domain Service */
class FormSubmissionServiceTest extends TestCase
{
    use RefreshDatabase;

    private SubmitPublicFormAction $submit;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->submit = $this->app->make(SubmitPublicFormAction::class);
    }

    /** 検証済み payload を DB に保存する
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_record_public_submission_persists_payload(): void
    {
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'お名前',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => false,
        ]);

        $this->submit->execute($this->input($form, ['name' => 'Alice']));

        $this->assertDatabaseHas('form_submissions', [
            'form_slug' => $form->slug,
        ]);
        $submission = FormSubmission::query()->where('form_slug', $form->slug)->first();
        $this->assertSame(['name' => 'Alice'], $submission?->payload);
        Mail::assertNothingSent();
    }

    /** 確認メール ON のとき送信者へ 1 通送る */
    public function test_record_public_submission_sends_confirmation_when_enabled(): void
    {
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->submit->execute($this->input($form, ['email' => 'ada@example.com']));

        Mail::assertSent(FormSubmissionConfirmationMail::class, function (FormSubmissionConfirmationMail $mail): bool {
            return $mail->hasTo('ada@example.com');
        });
    }

    /** datepicker 回答は確認メールで mailLocale 表記になり、DB は YYYY-MM-DD のまま */
    public function test_confirmation_mail_formats_datepicker_by_mail_locale(): void
    {
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
                [
                    'fieldKey' => 'visit_date',
                    'partType' => 'datepicker',
                    'label' => '来訪日',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->submit->execute($this->input(
            $form,
            [
                'email' => 'ada@example.com',
                'visit_date' => '2026-03-15',
            ],
            'ja',
        ));

        $submission = FormSubmission::query()->where('form_slug', $form->slug)->first();
        $this->assertSame('2026-03-15', $submission?->payload['visit_date'] ?? null);

        Mail::assertSent(
            FormSubmissionConfirmationMail::class,
            static function (FormSubmissionConfirmationMail $mail): bool {
                $rows = $mail->mail->rows;
                $dateRow = null;
                foreach ($rows as $row) {
                    if ($row['label'] === '来訪日') {
                        $dateRow = $row;
                        break;
                    }
                }

                return $dateRow !== null
                    && $dateRow['value'] === '2026/03/15'
                    && $dateRow['value'] !== '2026-03-15';
            },
        );
    }

    /** datepicker 回答の確認メール表記は訪問者 locale で分かれる */
    public function test_confirmation_mail_datepicker_follows_visitor_locale(): void
    {
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'Email',
                    'required' => true,
                ],
                [
                    'fieldKey' => 'visit_date',
                    'partType' => 'datepicker',
                    'label' => 'Visit date',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->submit->execute($this->input(
            $form,
            [
                'email' => 'ada@example.com',
                'visit_date' => '2026-03-15',
            ],
            'en',
        ));

        Mail::assertSent(
            FormSubmissionConfirmationMail::class,
            static function (FormSubmissionConfirmationMail $mail): bool {
                foreach ($mail->mail->rows as $row) {
                    if ($row['label'] === 'Visit date') {
                        return $row['value'] === '03/15/2026';
                    }
                }

                return false;
            },
        );
    }

    /** 動的検証失敗時は受信保存もメール送信もしない
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_invalid_submission_is_not_persisted_or_mailed(): void
    {
        Mail::fake();
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        try {
            $this->submit->execute($this->input($form, ['email' => 'not-an-email']));
            $this->fail('InvalidFormSubmission was not thrown.');
        } catch (InvalidFormSubmission $exception) {
            $this->assertArrayHasKey('email', $exception->errors);
        }

        $this->assertDatabaseCount('form_submissions', 0);
        Mail::assertNothingSent();
    }

    /** メール失敗時もコミット済み受信は保持し、例外を呼び出し元へ返す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_mail_failure_preserves_committed_submission(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);
        Mail::shouldReceive('to')
            ->once()
            ->with('ada@example.com')
            ->andThrow(new RuntimeException('mail failed'));

        try {
            $this->submit->execute($this->input($form, ['email' => 'ada@example.com']));
            $this->fail('Mail exception was not propagated.');
        } catch (RuntimeException $exception) {
            $this->assertSame('mail failed', $exception->getMessage());
        }

        $this->assertDatabaseHas('form_submissions', [
            'form_slug' => $form->slug,
        ]);
    }

    /**
     * @param Page                 $form          フォームページ
     * @param array<string, mixed> $payload       送信値
     * @param string               $visitorLocale 訪問者 locale
     */
    private function input(
        Page $form,
        array $payload,
        string $visitorLocale = 'ja',
    ): SubmitPublicFormInput {
        return new SubmitPublicFormInput(
            slug: $form->slug,
            viewer: new PublicSiteViewer(false, $visitorLocale),
            payload: $payload,
        );
    }
}
