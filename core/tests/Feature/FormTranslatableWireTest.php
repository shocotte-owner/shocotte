<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Enums\Visibility;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** フォームパーツ・完了メッセージの translatable Wire 契約 */
final class FormTranslatableWireTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 OFF 時は formParts label / options を string / list で保存し管理 API はその形で返す */
    public function test_admin_form_parts_accept_plain_label_and_options_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $created = $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'plain-form-parts',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => [
                [
                    'fieldKey' => 'type',
                    'partType' => 'radio',
                    'label' => '種別',
                    'required' => true,
                    'options' => ['一般', '採用'],
                ],
            ],
        ])->assertCreated();

        $created->assertJsonPath('formParts.0.label', '種別')
            ->assertJsonPath('formParts.0.options.0', '一般');

        $page = Page::query()->findOrFail($created->json('id'));
        $this->assertSame(['ja' => '種別'], $page->form_parts[0]['label'] ?? null);
        $this->assertSame(['ja' => ['一般', '採用']], $page->form_parts[0]['options'] ?? null);
    }

    /** 公開多言語 OFF 時は successMessage を string で保存する */
    public function test_admin_form_accepts_string_success_message_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'plain-success',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'successMessage' => '送信完了',
            'formParts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                    'options' => null,
                ],
            ],
        ])->assertCreated()
            ->assertJsonPath('successMessage', '送信完了');

        $page = Page::query()->where('slug', 'plain-success')->firstOrFail();
        $this->assertSame(['ja' => '送信完了'], $page->success_message);
    }

    /** 公開多言語 OFF 時は非 ja の locale マップキーを formParts label で拒否する */
    public function test_admin_form_rejects_non_ja_label_map_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'en-label-only',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => ['en' => 'Email'],
                    'required' => true,
                    'options' => null,
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts.0.label']);
    }

    /** 公開多言語 ON 時は formParts の locale マップを保存し公開 API は訪問者 locale で解決する */
    public function test_public_form_resolves_translated_parts_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'type',
                    'partType' => 'radio',
                    'label' => ['ja' => '種別', 'en' => 'Type'],
                    'required' => true,
                    'options' => [
                        'ja' => ['一般', '採用'],
                        'en' => ['General', 'Hiring'],
                    ],
                ],
            ],
            'success_message' => ['ja' => '送信しました', 'en' => 'Submitted'],
        ]);

        $this->call(
            'GET',
            '/api/forms/'.$form->slug,
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertOk()
            ->assertJsonPath('parts.0.label', 'Type')
            ->assertJsonPath('parts.0.options.0', 'General')
            ->assertJsonPath('successMessage', 'Submitted');

        $this->getJson('/api/forms/'.$form->slug)
            ->assertOk()
            ->assertJsonPath('parts.0.label', '種別')
            ->assertJsonPath('successMessage', '送信しました');
    }

    /** 公開多言語 ON 時は successMessage / footer の locale マップを管理 API が返す */
    public function test_admin_form_returns_locale_maps_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        Sanctum::actingAs(User::factory()->admin()->create());

        $page = Page::factory()->create([
            'page_type' => 'form',
            'success_message' => ['ja' => '完了日本語', 'en' => 'Done English'],
            'form_confirmation_email_footer' => ['ja' => 'フッター日本語', 'en' => 'Footer English'],
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => ['ja' => 'メール', 'en' => 'Email'],
                    'required' => true,
                ],
            ],
        ]);

        $this->getJson('/api/admin/pages/'.$page->id)
            ->assertOk()
            ->assertJsonPath('successMessage.ja', '完了日本語')
            ->assertJsonPath('successMessage.en', 'Done English')
            ->assertJsonPath('formConfirmationEmailFooter.ja', 'フッター日本語')
            ->assertJsonPath('formParts.0.label.ja', 'メール');
    }

    /** 送信レスポンス message は訪問者 locale の successMessage を返す */
    public function test_public_form_submit_returns_visitor_locale_success_message(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => ['ja' => 'メール', 'en' => 'Email'],
                    'required' => true,
                ],
            ],
            'success_message' => ['ja' => '日本語完了', 'en' => 'English done'],
        ]);

        $this->call(
            'POST',
            '/api/forms/'.$form->slug,
            ['email' => 'ada@example.com'],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertCreated()
            ->assertJsonPath('message', 'English done');
    }
}
