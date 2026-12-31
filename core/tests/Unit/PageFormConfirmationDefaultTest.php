<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** フォーム確認メールの製品既定 */
class PageFormConfirmationDefaultTest extends TestCase
{
    use RefreshDatabase;

    /** 未指定の新規フォームページは確認メール ON */
    public function test_new_form_page_defaults_confirmation_email_on(): void
    {
        /** @var list<array<string, mixed>> $formParts */
        $formParts = [
            [
                'fieldKey' => 'email',
                'partType' => 'input_email',
                'label' => ['ja' => 'メール', 'en' => 'Email'],
                'required' => true,
                'options' => null,
            ],
        ];

        $page = Page::query()->create([
            'title' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'slug' => 'e2e-form-confirm-default',
            'body' => ['ja' => '<p>x</p>', 'en' => '<p>x</p>'],
            'page_type' => 'form',
            'form_parts' => $formParts,
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
            'published_at' => now(),
        ]);

        self::assertTrue($page->form_send_confirmation_email);
        self::assertTrue((bool) $page->fresh()?->form_send_confirmation_email);
    }
}
