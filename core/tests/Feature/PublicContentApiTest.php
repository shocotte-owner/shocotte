<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\Visibility;
use App\Mail\FormSubmissionConfirmationMail;
use App\Models\Article;
use App\Models\Category;
use App\Models\FormSubmission;
use App\Models\Page;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開 API（記事・フォーム）の Resource 契約と会員限定ゲートを固定する
 */
class PublicContentApiTest extends TestCase
{
    use RefreshDatabase;

    /** @return list<array<string, mixed>> */
    private function sampleFormParts(): array
    {
        return [
            [
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => '氏名',
                'required' => true,
            ],
            [
                'fieldKey' => 'email',
                'partType' => 'input_email',
                'label' => 'メール',
                'required' => true,
            ],
            [
                'fieldKey' => 'message',
                'partType' => 'textarea',
                'label' => '内容',
                'required' => true,
            ],
        ];
    }

    /** 記事一覧は ArticleSummaryResource の形状（body を含まない）で返す */
    public function test_article_index_returns_summary_shape(): void
    {
        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $response = $this->getJson('/api/articles')->assertOk();

        $this->assertSame(
            ['id', 'title', 'slug', 'excerpt', 'visibility', 'publishedAt', 'categoryLabel', 'tagLabel'],
            array_keys($response->json('data.0')),
        );
    }

    /** 記事一覧は代表カテゴリ名を categoryLabel で返す */
    public function test_article_index_exposes_category_label(): void
    {
        $category = Category::factory()->create(['name' => 'プレスリリース']);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'プレスリリース');
    }

    /** カテゴリ未設定の記事は categoryLabel が空文字 */
    public function test_article_index_returns_empty_category_label_without_categories(): void
    {
        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', '');
    }

    /** 記事一覧は代表タグ名を tagLabel で返す */
    public function test_article_index_exposes_tag_label(): void
    {
        $tag = Tag::factory()->create(['name' => 'リリース']);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->tags()->sync([$tag->id]);

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonPath('data.0.tagLabel', 'リリース');
    }

    /** タグ未設定の記事は tagLabel が空文字 */
    public function test_article_index_returns_empty_tag_label_without_tags(): void
    {
        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonPath('data.0.tagLabel', '');
    }

    /** 未ログインでは会員限定記事は一覧に出ない */
    public function test_article_index_hides_member_only_for_guest(): void
    {
        Article::factory()->create(['visibility' => Visibility::Public->value]);
        Article::factory()->create(['visibility' => Visibility::Member->value]);

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    /** 会員（ログイン済み）では会員限定記事も一覧に出る */
    public function test_article_index_shows_member_only_for_member(): void
    {
        Article::factory()->create(['visibility' => Visibility::Public->value]);
        Article::factory()->create(['visibility' => Visibility::Member->value]);

        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    /** 記事詳細は ArticleResource の形状（body を含む）で返す */
    public function test_article_show_returns_detail_shape(): void
    {
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);

        $response = $this->getJson('/api/articles/'.$article->slug)->assertOk();

        $response->assertJsonPath('id', $article->id)
            ->assertJsonPath('slug', $article->slug)
            ->assertJsonPath('categoryLabel', '')
            ->assertJsonPath('tagLabel', '');
        $this->assertArrayHasKey('body', $response->json());
    }

    /** 記事詳細は紐づく代表カテゴリ・タグ名を返す */
    public function test_article_show_exposes_category_and_tag_labels(): void
    {
        $category = Category::factory()->create(['name' => 'ニュース']);
        $tag = Tag::factory()->create(['name' => '重要']);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);

        $this->getJson('/api/articles/'.$article->slug)
            ->assertOk()
            ->assertJsonPath('categoryLabel', 'ニュース')
            ->assertJsonPath('tagLabel', '重要');
    }

    /** 会員限定記事は未ログインだと 404（未存在と同型） */
    public function test_member_only_article_show_is_404_for_guest(): void
    {
        $article = Article::factory()->create(['visibility' => Visibility::Member->value]);

        $this->getJson('/api/articles/'.$article->slug)->assertNotFound();
    }

    /** 公開フォームは PublicFormResource の形状で返す */
    public function test_public_form_show_returns_form_shape(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'eyebrow' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'form_parts' => $this->sampleFormParts(),
            'success_message' => 'カスタム完了文',
        ]);

        $response = $this->getJson('/api/forms/'.$form->slug)->assertOk();

        $this->assertSame(
            ['id', 'title', 'slug', 'eyebrow', 'body', 'metaTitle', 'metaDescription', 'successMessage', 'parts'],
            array_keys($response->json()),
        );
        $this->assertSame('お問い合わせ', $response->json('eyebrow'));
        $this->assertCount(3, $response->json('parts'));
        $this->assertSame('input_text', $response->json('parts.0.partType'));
        $this->assertSame('カスタム完了文', $response->json('successMessage'));
        $this->assertFalse($response->json('parts.0.birthdate'));
    }

    /** DB に焼き付いた ui.* ラベルは公開 API で翻訳して返す */
    public function test_public_form_show_resolves_baked_i18n_labels(): void
    {
        app()->setLocale('ja');

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'ui.formParts.defaults.name',
                    'required' => true,
                    'options' => null,
                ],
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'ui.formParts.defaults.email',
                    'required' => true,
                    'options' => null,
                ],
            ],
        ]);

        $this->getJson('/api/forms/'.$form->slug)
            ->assertOk()
            ->assertJsonPath('parts.0.label', 'お名前')
            ->assertJsonPath('parts.1.label', 'メールアドレス');
    }

    /** form_parts 空の公開フォームは parts: [] を返す（暗黙注入なし） */
    public function test_public_form_show_returns_empty_parts_without_injection(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => null,
        ]);

        $this->getJson('/api/forms/'.$form->slug)
            ->assertOk()
            ->assertJsonPath('parts', []);
    }

    /** 必須パーツ欠落の POST は 422（キーは fieldKey camelCase） */
    public function test_public_form_submit_returns_422_for_missing_required_parts(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => $this->sampleFormParts(),
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'name' => 'Ada',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'message']);
    }

    /** 公開フォーム 422 は Public locale の日本語＋パーツラベルで返す */
    public function test_public_form_submit_validation_messages_use_public_locale_and_labels(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => $this->sampleFormParts(),
        ]);

        $this->postJson('/api/forms/'.$form->slug, [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', '氏名は必須です。');
    }

    /** パーツ 0 件フォームへの POST は 422 */
    public function test_public_form_submit_rejects_empty_parts_form(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => null,
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'name' => 'Ada',
        ])->assertUnprocessable();
    }

    /** フォーム送信 payload は検証済み camel キーのみ JSON 保存する */
    public function test_public_form_submit_preserves_camel_payload_keys(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'fullName',
                    'partType' => 'input_text',
                    'label' => '氏名',
                    'required' => true,
                ],
                [
                    'fieldKey' => 'emailAddress',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'fullName' => 'Ada Lovelace',
            'emailAddress' => 'ada@example.com',
        ])->assertCreated();

        $submission = FormSubmission::query()->where('form_slug', $form->slug)->first();

        $this->assertNotNull($submission);
        $this->assertSame(
            ['fullName' => 'Ada Lovelace', 'emailAddress' => 'ada@example.com'],
            $submission->payload,
        );
        $this->assertSame(
            ['fullName' => '氏名', 'emailAddress' => 'メール'],
            $submission->labels,
        );
    }

    /** 送信レスポンス message は success_message またはデフォルト文 */
    public function test_public_form_submit_returns_custom_success_message(): void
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
            'success_message' => 'お問い合わせを受け付けました。',
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'email' => 'ada@example.com',
        ])
            ->assertCreated()
            ->assertJsonPath('message', 'お問い合わせを受け付けました。');
    }

    /** 確認メール ON + input_email パーツ → 1 通送信 */
    public function test_public_form_submit_sends_confirmation_email_when_enabled(): void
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
                    'fieldKey' => 'message',
                    'partType' => 'textarea',
                    'label' => '内容',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
            'form_confirmation_email_footer' => 'ご不明点はお問い合わせください。',
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'email' => 'ada@example.com',
            'message' => 'テスト本文',
        ])->assertCreated();

        Mail::assertSent(FormSubmissionConfirmationMail::class, function (FormSubmissionConfirmationMail $mail): bool {
            return $mail->hasTo('ada@example.com');
        });
    }

    /** checkbox 複数選択は pipe 区切り文字列で保存する */
    public function test_public_form_submit_accepts_checkbox_multi_value(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'source',
                    'partType' => 'checkbox',
                    'label' => '経路',
                    'required' => true,
                    'options' => ['検索', 'SNS'],
                ],
            ],
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'source' => '検索|SNS',
        ])->assertCreated();

        $submission = FormSubmission::query()->where('form_slug', $form->slug)->first();
        $this->assertSame('検索|SNS', $submission?->payload['source']);
    }

    /** datepicker の birthdate 付きパーツは未来日送信を 422 にする */
    public function test_public_form_submit_rejects_future_date_on_birthdate_part(): void
    {
        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'birthday',
                    'partType' => 'datepicker',
                    'label' => '生年月日',
                    'required' => true,
                    'options' => null,
                    'birthdate' => true,
                ],
            ],
        ]);

        $this->postJson('/api/forms/'.$form->slug, [
            'birthday' => now()->addDay()->format('Y-m-d'),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['birthday']);
    }
}
