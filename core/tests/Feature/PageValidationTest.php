<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Media;
use App\Models\Page;
use App\Models\User;
use App\Support\ContentHtmlLimits;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 固定ページ Domain validation の HTTP 契約
 */
class PageValidationTest extends TestCase
{
    use RefreshDatabase;

    /** 言語コードと同じ slug の通常ページは 422 */
    public function test_store_rejects_locale_code_slug(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'en',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 公開ルート／プロキシと衝突する slug は 422（到達不能ページを作れない） */
    public function test_store_rejects_public_route_collision_slugs(): void
    {
        $this->actingAsAdmin();

        foreach (['resolve', 'storage', 'sanctum', 'mcp'] as $slug) {
            $this->postJson('/api/admin/pages', [
                'title' => 'Page',
                'slug' => $slug,
                'pageType' => 'normal',
                'status' => ContentStatus::Draft->value,
                'visibility' => Visibility::Public->value,
            ])->assertUnprocessable()
                ->assertJsonValidationErrors(['slug']);
        }
    }

    /** 大文字の言語コード slug も 422 */
    public function test_store_rejects_uppercase_locale_code_slug(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'JA',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 言語コードを含むだけの slug は拒否しない */
    public function test_store_accepts_slug_that_is_not_a_locale_code(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'english',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated()
            ->assertJsonPath('slug', 'english');
    }

    /** 言語コード slug のフォームページは 422 */
    public function test_store_rejects_form_page_with_locale_code_slug(): void
    {
        $this->actingAsAdmin();

        $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => '名前',
                    'required' => true,
                    'options' => null,
                ]],
                'ja',
            ),
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 使用済み slug は Domain Service から 422 へ変換される */
    public function test_store_rejects_duplicate_slug(): void
    {
        Page::factory()->create(['slug' => 'already-used']);
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'already-used',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** formParts.*.partType を受理する */
    public function test_store_accepts_camel_form_part_type(): void
    {
        $this->actingAsAdmin();

        $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => '名前',
                    'required' => true,
                    'options' => null,
                ]],
                'wire-part-type',
            ),
        )->assertCreated()
            ->assertJsonPath('formParts.0.partType', 'input_text');
    }

    /** formParts.*.part_type だけでは拒否する */
    public function test_store_rejects_snake_form_part_type(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'name',
                    'part_type' => 'input_text',
                    'label' => '名前',
                    'required' => true,
                    'options' => null,
                ]],
                'wire-snake-part-type',
            ),
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts.0.partType']);

        $errorKeys = array_keys($response->json('errors'));
        $this->assertNotContains('formParts.0.part_type', $errorKeys);
        $this->assertNotContains('form_parts.0.part_type', $errorKeys);
        $this->assertNotContains('form_parts.0.partType', $errorKeys);
    }

    /** formParts.*.validationRegex を受理する */
    public function test_store_accepts_camel_validation_regex(): void
    {
        $this->actingAsAdmin();

        $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'code',
                    'partType' => 'input_regex',
                    'label' => 'コード',
                    'required' => true,
                    'options' => null,
                    'validationRegex' => '^[A-Z]{3}$',
                ]],
                'wire-validation-regex',
            ),
        )->assertCreated()
            ->assertJsonPath('formParts.0.validationRegex', '^[A-Z]{3}$');
    }

    /** formParts.*.validation_regex だけでは input_regex を満たさない */
    public function test_store_rejects_snake_validation_regex_for_input_regex(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'code',
                    'partType' => 'input_regex',
                    'label' => 'コード',
                    'required' => true,
                    'options' => null,
                    'validation_regex' => '^[A-Z]{3}$',
                ]],
                'wire-snake-validation-regex',
            ),
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts.0.validationRegex']);

        $errorKeys = array_keys($response->json('errors'));
        $this->assertNotContains('formParts.0.validation_regex', $errorKeys);
        $this->assertNotContains('form_parts.0.validation_regex', $errorKeys);
    }

    /** form は formParts が空だと拒否する */
    public function test_store_form_rejects_empty_form_parts(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'form-empty-parts',
            'pageType' => 'form',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'formParts' => [],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts']);
    }

    /** body が上限を超えると 422 */
    public function test_store_rejects_body_over_html_limit(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'body-over-limit',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'body' => str_repeat('a', ContentHtmlLimits::BODY_MAX + 1),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['body']);
    }

    /** formParts が件数上限を超えると 422 */
    public function test_store_rejects_form_parts_over_limit(): void
    {
        $this->actingAsAdmin();
        $parts = [];
        for ($i = 0; $i < ContentHtmlLimits::FORM_PARTS_MAX + 1; $i++) {
            $parts[] = [
                'fieldKey' => 'field_'.$i,
                'partType' => 'input_text',
                'label' => 'Field '.$i,
                'required' => false,
            ];
        }

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'form-parts-over-limit',
            'pageType' => 'form',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'formParts' => $parts,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts']);
    }

    /** articles は formParts を必須にしない */
    public function test_store_articles_allows_missing_form_parts(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'News Hub',
            'slug' => 'articles-hub-validation',
            'pageType' => 'articles',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated()
            ->assertJsonPath('pageType', 'articles');
    }

    /** radio は空 options を拒否する */
    public function test_store_rejects_radio_with_empty_options(): void
    {
        $this->actingAsAdmin();

        $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'kind',
                    'partType' => 'radio',
                    'label' => '種別',
                    'required' => true,
                    'options' => [],
                ]],
                'radio-empty-options',
            ),
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts.0.options']);
    }

    /** checkbox は options 欠落を拒否する */
    public function test_store_rejects_checkbox_without_options(): void
    {
        $this->actingAsAdmin();

        $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'prefs',
                    'partType' => 'checkbox',
                    'label' => '希望',
                    'required' => false,
                ]],
                'checkbox-missing-options',
            ),
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['formParts.0.options']);
    }

    /** テキスト入力に options / validationRegex を求めない */
    public function test_store_does_not_require_options_or_regex_for_text(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson(
            '/api/admin/pages',
            $this->formPagePayload(
                [[
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => '名前',
                    'required' => true,
                    'options' => null,
                    'validationRegex' => '',
                ]],
                'text-no-extra-fields',
            ),
        )->assertCreated();

        $errorKeys = array_keys($response->json('errors') ?? []);
        $this->assertNotContains('formParts.0.options', $errorKeys);
        $this->assertNotContains('formParts.0.validationRegex', $errorKeys);
    }

    /** 通常固定の eyebrow / lead を locale マップで保存・管理詳細に返す */
    public function test_store_persists_eyebrow_and_lead_maps(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);
        $this->actingAsAdmin();

        $response = $this->postJson('/api/admin/pages', [
            'title' => ['ja' => 'この書肆', 'en' => 'About Folio'],
            'eyebrow' => ['ja' => '書肆', 'en' => 'Folio'],
            'lead' => [
                'ja' => '紙と余白のための小さな書肆です。',
                'en' => 'A small folio for paper and margins.',
            ],
            'slug' => 'about-eyebrow',
            'pageType' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated();

        $response
            ->assertJsonPath('eyebrow.ja', '書肆')
            ->assertJsonPath('eyebrow.en', 'Folio')
            ->assertJsonPath('lead.ja', '紙と余白のための小さな書肆です。')
            ->assertJsonPath('lead.en', 'A small folio for paper and margins.');

        $this->assertDatabaseHas('pages', ['slug' => 'about-eyebrow']);
        $page = Page::query()->where('slug', 'about-eyebrow')->firstOrFail();
        $this->assertSame(['ja' => '書肆', 'en' => 'Folio'], $page->eyebrow);
    }

    /** 記事一覧ハブの eyebrow を locale マップで保存する（lead 列は使わない） */
    public function test_store_articles_hub_persists_eyebrow_map(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);
        $this->actingAsAdmin();

        $response = $this->postJson('/api/admin/pages', [
            'title' => ['ja' => '会員文庫', 'en' => 'Member library'],
            'eyebrow' => ['ja' => '文庫', 'en' => 'Library'],
            'slug' => 'member-library-hub',
            'pageType' => 'articles',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated();

        $response
            ->assertJsonPath('eyebrow.ja', '文庫')
            ->assertJsonPath('eyebrow.en', 'Library');

        $page = Page::query()->where('slug', 'member-library-hub')->firstOrFail();
        $this->assertSame(['ja' => '文庫', 'en' => 'Library'], $page->eyebrow);
        $this->assertNull($page->lead);
    }

    /** フォーム固定の eyebrow を locale マップで保存する */
    public function test_store_form_persists_eyebrow_map(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);
        $this->actingAsAdmin();

        $response = $this->postJson('/api/admin/pages', [
            'title' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'eyebrow' => ['ja' => '連絡', 'en' => 'Contact'],
            'slug' => 'contact-eyebrow',
            'pageType' => 'form',
            'formParts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => ['ja' => 'お名前', 'en' => 'Name'],
                    'required' => true,
                    'options' => null,
                ],
            ],
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated();

        $response
            ->assertJsonPath('eyebrow.ja', '連絡')
            ->assertJsonPath('eyebrow.en', 'Contact');

        $page = Page::query()->where('slug', 'contact-eyebrow')->firstOrFail();
        $this->assertSame(['ja' => '連絡', 'en' => 'Contact'], $page->eyebrow);
    }

    /** 通常固定の CTA と heroMediaId を保存する */
    public function test_store_persists_cta_and_hero_media(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);
        $this->actingAsAdmin();

        $media = Media::factory()->create([
            'mime_type' => 'image/png',
            'path' => 'media/e2e-hero.png',
        ]);

        $response = $this->postJson('/api/admin/pages', [
            'title' => ['ja' => '会社概要', 'en' => 'About'],
            'ctaLabel' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'ctaHref' => '/contact',
            'heroMediaId' => $media->id,
            'slug' => 'about-cta',
            'pageType' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
        ])->assertCreated();

        $response
            ->assertJsonPath('ctaLabel.ja', 'お問い合わせ')
            ->assertJsonPath('ctaLabel.en', 'Contact')
            ->assertJsonPath('ctaHref', '/contact')
            ->assertJsonPath('heroMediaId', $media->id)
            ->assertJsonPath('heroMediaPath', 'media/e2e-hero.png');
    }

    /** 非画像の heroMediaId は 422 */
    public function test_store_rejects_non_image_hero_media(): void
    {
        $this->actingAsAdmin();

        $media = Media::factory()->create([
            'mime_type' => 'application/pdf',
            'path' => 'media/e2e-doc.pdf',
        ]);

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'heroMediaId' => $media->id,
            'slug' => 'bad-hero',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['heroMediaId']);
    }

    /** eyebrow が長すぎると 422（errors キーは camel） */
    public function test_store_rejects_oversized_eyebrow(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'eyebrow' => str_repeat('あ', 101),
            'slug' => 'long-eyebrow',
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['eyebrow']);
    }

    /** 管理者で認証する */
    private function actingAsAdmin(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
    }

    /**
     * form ページ作成のペイロード
     *
     * @param  list<array<string, mixed>> $formParts パーツ
     * @param  string                     $slug      Slug
     * @return array<string, mixed>
     */
    private function formPagePayload(array $formParts, string $slug): array
    {
        return [
            'title' => 'Wire Form',
            'slug' => $slug,
            'pageType' => 'form',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'formParts' => $formParts,
        ];
    }
}
