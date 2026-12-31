<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\ActivityLog;
use App\Models\Article;
use App\Models\Category;
use App\Models\FormSubmission;
use App\Models\Media;
use App\Models\Page;
use App\Models\Role;
use App\Models\Setting;
use App\Models\Tag;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Database\Seeders\DefaultRolesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ResolvesRoleIds;
use Tests\TestCase;

/**
 * 管理 API の出力契約（Resource 形状）と ability 認可を固定する
 *
 * standard では admin=全許可 / editor=記事周辺のみ。管理者専用エンドポイントは editor 403
 */
class AdminResourceApiTest extends TestCase
{
    use RefreshDatabase;
    use ResolvesRoleIds;

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    // --- 固定ページ -------------------------------------------------------

    /** ページ一覧は body を含まない AdminPageResource 形状 */
    public function test_pages_index_omits_body(): void
    {
        Page::factory()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/pages')->assertOk();

        $keys = array_keys($response->json('data.0'));
        $this->assertContains('title', $keys);
        $this->assertContains('pageType', $keys);
        $this->assertNotContains('body', $keys);
    }

    /** ページ詳細は body を含む */
    public function test_pages_show_includes_body(): void
    {
        $page = Page::factory()->create();
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/pages/'.$page->id)
            ->assertOk()
            ->assertJsonPath('id', $page->id)
            ->assertJsonStructure(['id', 'title', 'slug', 'body', 'status', 'visibility']);
    }

    /** ページ作成は Wire camel のモデル属性を受け付ける */
    public function test_pages_store_accepts_camel_wire_keys(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/pages', [
            'title' => 'About',
            'slug' => 'about',
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
            'publishedAt' => '2026-01-01T00:00:00+09:00',
        ])->assertCreated()
            ->assertJsonPath('pageType', 'normal');

        $this->assertDatabaseHas('pages', [
            'slug' => 'about',
            'page_type' => 'normal',
        ]);
    }

    /** ページ作成は Wire snake のモデル属性を無視する（camel のみ） */
    public function test_pages_store_ignores_snake_wire_keys_for_model_attributes(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/pages', [
            'title' => 'Legacy',
            'slug' => 'legacy',
            'page_type' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['pageType']);
    }

    /** 422 の errors キーは camelCase */
    public function test_validation_errors_use_camel_case_field_keys(): void
    {
        Sanctum::actingAs($this->admin());

        $response = $this->postJson('/api/admin/pages', [
            'title' => 'Incomplete',
        ])->assertUnprocessable();

        $errorKeys = array_keys($response->json('errors'));

        $this->assertContains('pageType', $errorKeys);
        $this->assertNotContains('page_type', $errorKeys);
    }

    /** form ページは formParts を受け付け詳細に返す */
    public function test_pages_form_store_and_show_return_form_parts(): void
    {
        Sanctum::actingAs($this->admin());

        $formParts = [
            [
                'fieldKey' => 'companyName',
                'partType' => 'input_text',
                'label' => '会社名',
                'required' => true,
                'options' => null,
            ],
            [
                'fieldKey' => 'inquiryType',
                'partType' => 'radio',
                'label' => '種別',
                'required' => false,
                'options' => ['一般', '採用'],
            ],
        ];

        $created = $this->postJson('/api/admin/pages', [
            'title' => 'Contact',
            'slug' => 'contact-builder',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => $formParts,
        ])->assertCreated();

        $created->assertJsonPath('formParts.0.fieldKey', 'companyName')
            ->assertJsonPath('formParts.0.partType', 'input_text')
            ->assertJsonPath('formParts.1.options.0', '一般');

        $pageId = $created->json('id');

        $this->getJson('/api/admin/pages/'.$pageId)
            ->assertOk()
            ->assertJsonPath('formParts.0.fieldKey', 'companyName')
            ->assertJsonPath('formParts.1.partType', 'radio');

        $this->putJson('/api/admin/pages/'.$pageId, [
            'title' => 'Contact Updated',
            'slug' => 'contact-builder',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'updatedAt' => $created->json('updatedAt'),
            'formParts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                    'options' => null,
                ],
            ],
        ])->assertOk()
            ->assertJsonPath('formParts.0.partType', 'input_email');
    }

    /** 管理 API は保存時に ui.* 焼き付きラベルを翻訳して永続化する */
    public function test_pages_form_store_resolves_baked_i18n_labels(): void
    {
        Sanctum::actingAs($this->admin());

        $created = $this->postJson('/api/admin/pages', [
            'title' => 'I18n Contact',
            'slug' => 'i18n-contact',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'ui.formParts.defaults.name',
                    'required' => true,
                    'options' => null,
                ],
            ],
        ])->assertCreated();

        $created->assertJsonPath('formParts.0.label', 'お名前');

        $page = Page::query()->findOrFail($created->json('id'));
        $this->assertSame(['ja' => 'お名前'], $page->form_parts[0]['label'] ?? null);
    }

    /** 保存済みプレーン label は admin_locale 切替でも再翻訳されない（I2 / A8） */
    public function test_pages_form_show_keeps_baked_plain_label_after_locale_switch(): void
    {
        $admin = User::factory()->admin()->create(['admin_locale' => 'ja']);
        Sanctum::actingAs($admin);

        $created = $this->postJson('/api/admin/pages', [
            'title' => 'Locale Sticky Form',
            'slug' => 'locale-sticky-form',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => [
                [
                    'fieldKey' => 'name',
                    'partType' => 'input_text',
                    'label' => 'ui.formParts.defaults.name',
                    'required' => true,
                    'options' => null,
                ],
            ],
        ])->assertCreated();

        $created->assertJsonPath('formParts.0.label', 'お名前');
        $pageId = $created->json('id');

        $admin->forceFill(['admin_locale' => 'en'])->save();
        Sanctum::actingAs($admin->fresh());

        $shown = $this->getJson('/api/admin/pages/'.$pageId)->assertOk();
        $shown->assertJsonPath('formParts.0.label', 'お名前');
        $this->assertNotSame('Name', $shown->json('formParts.0.label'));
    }

    /** form ページは successMessage / 確認メール設定を受け付ける */
    public function test_pages_form_store_accepts_form_page_settings(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/pages', [
            'title' => 'Contact Settings',
            'slug' => 'contact-settings',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'successMessage' => '送信完了カスタム',
            'formSendConfirmationEmail' => true,
            'formConfirmationEmailFieldKey' => 'email',
            'formConfirmationEmailFooter' => 'フッター文',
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
            ->assertJsonPath('successMessage', '送信完了カスタム')
            ->assertJsonPath('formSendConfirmationEmail', true)
            ->assertJsonPath('formConfirmationEmailFieldKey', 'email')
            ->assertJsonPath('formConfirmationEmailFooter', 'フッター文');
    }

    /** form ページは datepicker パーツの birthdate を受け付ける */
    public function test_pages_form_store_accepts_datepicker_birthdate_flag(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/pages', [
            'title' => 'Birth Form',
            'slug' => 'birth-form',
            'pageType' => 'form',
            'status' => 'published',
            'visibility' => 'public',
            'formParts' => [
                [
                    'fieldKey' => 'birthday',
                    'partType' => 'datepicker',
                    'label' => '生年月日',
                    'required' => true,
                    'options' => null,
                    'birthdate' => true,
                ],
            ],
        ])->assertCreated()
            ->assertJsonPath('formParts.0.birthdate', true);
    }

    // --- 記事 --------------------------------------------------------------

    /** 記事作成は Wire camel のモデル属性を受け付ける */
    public function test_articles_store_accepts_camel_wire_keys(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/articles', [
            'title' => 'News',
            'slug' => 'news-post',
            'body' => '<p>hello</p>',
            'status' => 'published',
            'visibility' => 'public',
            'publishedAt' => '2026-01-01T00:00:00+09:00',
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertCreated()
            ->assertJsonPath('slug', 'news-post');

        $this->assertDatabaseHas('articles', [
            'slug' => 'news-post',
        ]);
    }

    /** 記事作成は Wire snake の日時属性を無視する（camel のみ） */
    public function test_articles_store_ignores_snake_wire_keys_for_model_attributes(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/articles', [
            'title' => 'Snake Date',
            'slug' => 'snake-date',
            'status' => 'published',
            'visibility' => 'public',
            'published_at' => '2026-01-01T00:00:00+09:00',
        ])->assertCreated();

        $this->assertDatabaseHas('articles', [
            'slug' => 'snake-date',
            'published_at' => null,
        ]);
    }

    /** 記事更新は Wire camel のモデル属性を受け付ける */
    public function test_articles_update_accepts_camel_wire_keys(): void
    {
        Sanctum::actingAs($this->admin());

        $article = Article::factory()->create(['title' => ['ja' => 'Before']]);

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => 'After',
            'slug' => $article->slug,
            'body' => $article->body,
            'status' => 'published',
            'visibility' => 'public',
            'publishedAt' => '2026-02-01T00:00:00+09:00',
            'updatedAt' => ContentOptimisticLock::toWire($article->updated_at),
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertOk()
            ->assertJsonPath('title', 'After');

        $article->refresh();
        $this->assertSame(['ja' => 'After'], $article->title);
    }

    // --- カテゴリ・タグ ----------------------------------------------------

    /** taxonomy は TermResource（id/name/slug）に固定 */
    public function test_taxonomy_index_term_shape(): void
    {
        Category::factory()->create();
        Tag::factory()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/taxonomy')->assertOk();

        $this->assertSame(['id', 'name', 'slug'], array_keys($response->json('categories.0')));
        $this->assertSame(['id', 'name', 'slug'], array_keys($response->json('tags.0')));
    }

    /** カテゴリ作成は 201 で TermResource を返す */
    public function test_taxonomy_store_category_returns_term(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/taxonomy/categories', ['name' => 'News'])
            ->assertCreated()
            ->assertJsonStructure(['id', 'name', 'slug']);
    }

    /** カテゴリ作成は CategoryRequest で検証され、name 必須 */
    public function test_taxonomy_store_category_requires_name(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/taxonomy/categories', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    /** タグ作成は TagRequest で検証され、name 必須 */
    public function test_taxonomy_store_tag_requires_name(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/taxonomy/tags', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    /** カテゴリ更新は TermResource を返す */
    public function test_taxonomy_update_category_returns_term(): void
    {
        Sanctum::actingAs($this->admin());

        $category = Category::factory()->create(['name' => 'News', 'slug' => 'news']);

        $this->putJson('/api/admin/taxonomy/categories/'.$category->id, [
            'name' => 'Updated',
            'slug' => 'updated',
        ])->assertOk()
            ->assertJsonPath('name', 'Updated')
            ->assertJsonPath('slug', 'updated');
    }

    /** タグ更新は slug 一意制約を守る */
    public function test_taxonomy_update_tag_rejects_duplicate_slug(): void
    {
        Sanctum::actingAs($this->admin());

        Tag::factory()->create(['slug' => 'taken']);
        $tag = Tag::factory()->create(['slug' => 'mine']);

        $this->putJson('/api/admin/taxonomy/tags/'.$tag->id, [
            'name' => 'Mine',
            'slug' => 'taken',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 記事は SEO 専用フィールドを保存・返却する */
    public function test_articles_store_persists_seo_fields(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/articles', [
            'title' => 'SEO Post',
            'slug' => 'seo-post',
            'status' => 'published',
            'visibility' => 'public',
            'metaTitle' => 'Custom Title',
            'metaDescription' => 'Custom description',
        ])->assertCreated()
            ->assertJsonPath('metaTitle', 'Custom Title')
            ->assertJsonPath('metaDescription', 'Custom description');

        $article = Article::query()->where('slug', 'seo-post')->firstOrFail();
        $this->assertSame(['ja' => 'Custom Title'], $article->meta_title);
        $this->assertSame(['ja' => 'Custom description'], $article->meta_description);
    }

    // --- メディア ----------------------------------------------------------

    /** アップロードは 201 で MediaResource を返す */
    public function test_media_store_returns_media_shape(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->admin());

        // コンテナの GD に依存しないよう、image() ではなく mime 指定の擬似ファイルを使う
        $this->postJson('/api/admin/media', [
            'file' => UploadedFile::fake()->create('photo.jpg', 20, 'image/jpeg'),
        ])
            ->assertCreated()
            ->assertJsonStructure(['id', 'path', 'originalName', 'mimeType', 'size', 'createdAt'])
            ->assertJsonPath('originalName', 'photo.jpg');
    }

    /** アップロードは MediaUploadRequest で検証され、file 必須 */
    public function test_media_store_requires_file(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/media', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }

    /** メディア一覧は MediaResource 形状 */
    public function test_media_index_shape(): void
    {
        Media::factory()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/media')->assertOk();

        $this->assertSame(
            ['id', 'path', 'originalName', 'mimeType', 'size', 'createdAt', 'inUse', 'usedIn'],
            array_keys($response->json('data.0')),
        );
    }

    // --- ユーザー ----------------------------------------------------------

    /** 管理ユーザー一覧は AdminUserResource 形状（emailVerifiedAt なし） */
    public function test_users_backend_index_shape(): void
    {
        User::factory()->editor()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/users/backend')->assertOk();

        $backendKeys = array_keys($response->json('data.0'));
        $this->assertContains('role', $backendKeys);
        $this->assertContains('roleId', $backendKeys);
        $this->assertContains('roleName', $backendKeys);
        $this->assertContains('loginDisabled', $backendKeys);
        $this->assertNotContains('emailVerifiedAt', $backendKeys);
    }

    /** カスタム role_id の表示名は roleName（互換 role は RoleSlug のまま） */
    public function test_users_backend_index_exposes_custom_role_name(): void
    {
        $this->seed(DefaultRolesSeeder::class);
        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => 'マスター',
            'can_access_backend' => false,
            'is_builtin' => false,
        ]);
        $user = User::factory()->editor()->create([
            'role_id' => $custom->id,
        ]);
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/users/backend')
            ->assertOk()
            ->assertJsonFragment([
                'id' => $user->id,
                'role' => RoleSlug::Editor->value,
                'roleId' => $custom->id,
                'roleName' => 'マスター',
            ]);
    }

    /** 会員一覧は emailVerifiedAt を含む */
    public function test_users_customers_index_shape(): void
    {
        User::factory()->create(['role' => RoleSlug::Customer->value]);
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/users/customers')->assertOk();

        $this->assertContains('emailVerifiedAt', array_keys($response->json('data.0')));
    }

    /** show は AdminUserResource 形状を返す */
    public function test_users_show_returns_resource(): void
    {
        $user = User::factory()->editor()->create();
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/users/'.$user->id)
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', $user->email);
    }

    /** editor はユーザー管理に 403（管理者専用） */
    public function test_users_backend_index_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/users/backend')->assertForbidden();
    }

    /** ユーザー作成は UserStoreRequest で検証され、不備は 422 camelCase errors */
    public function test_users_store_validates_required_fields(): void
    {
        Sanctum::actingAs($this->admin());

        $response = $this->postJson('/api/admin/users', [])->assertUnprocessable();

        $this->assertSame(
            ['name', 'email', 'password', 'roleId'],
            array_keys($response->json('errors')),
        );
    }

    /** ユーザー作成は妥当な入力で 201 */
    public function test_users_store_creates_user(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/users', [
            'name' => 'New Editor',
            'email' => 'new-editor@example.com',
            'password' => 'password123',
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertCreated()
            ->assertJsonPath('email', 'new-editor@example.com');

        $this->assertDatabaseHas('users', ['email' => 'new-editor@example.com']);
    }

    /** ユーザー更新は UserUpdateRequest で検証し、パスワード未指定時は既存を維持する */
    public function test_users_update_without_password_keeps_hash(): void
    {
        $user = User::factory()->editor()->create([
            'email' => 'editor@example.com',
            'password' => Hash::make('old-password'),
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$user->id, [
            'name' => 'Renamed',
            'email' => 'editor@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertOk()
            ->assertJsonPath('name', 'Renamed');

        $user->refresh();
        $this->assertTrue(Hash::check('old-password', $user->password));
    }

    /** 名前なし会員の更新は name null のまま許可する */
    public function test_users_update_allows_null_name(): void
    {
        $user = User::factory()->unnamed()->create([
            'email' => 'unnamed-member@example.com',
            'role' => RoleSlug::Customer->value,
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$user->id, [
            'name' => null,
            'email' => 'unnamed-member@example.com',
            'roleId' => $this->roleId(RoleSlug::Customer),
        ])->assertOk()
            ->assertJsonPath('name', null);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => null,
            'email' => 'unnamed-member@example.com',
        ]);
    }

    /** 会員を非会員ロールへ変更しようとすると 422 */
    public function test_users_update_rejects_changing_customer_role(): void
    {
        $user = User::factory()->create([
            'email' => 'member-locked@example.com',
            'role' => RoleSlug::Customer->value,
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$user->id, [
            'name' => 'Still Member',
            'email' => 'member-locked@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => RoleSlug::Customer->value,
            'email' => 'member-locked@example.com',
        ]);
    }

    /** スーパーユーザのロール変更は 422 */
    public function test_users_update_rejects_changing_superuser_role(): void
    {
        $target = User::factory()->superuser()->create([
            'email' => 'superuser-locked@example.com',
            'name' => 'Super',
        ]);
        Sanctum::actingAs($target);

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => 'Super',
            'email' => 'superuser-locked@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'role' => RoleSlug::Admin->value,
            'email' => 'superuser-locked@example.com',
        ]);
    }

    /** 他の管理者はスーパーユーザの名前を変更できない */
    public function test_users_update_rejects_other_admin_updating_superuser_profile(): void
    {
        $target = User::factory()->superuser()->create([
            'email' => 'super-profile@example.com',
            'name' => 'Keep Super',
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => 'Hacked',
            'email' => 'super-profile@example.com',
            'roleId' => $this->roleId(RoleSlug::Admin),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['user']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'name' => 'Keep Super',
            'email' => 'super-profile@example.com',
        ]);
    }

    /** スーパーユーザでない管理者のロール変更は許可する */
    public function test_users_update_allows_changing_non_superuser_admin_role(): void
    {
        $target = User::factory()->admin()->create([
            'email' => 'admin-demote@example.com',
            'name' => 'Admin Two',
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => 'Admin Two',
            'email' => 'admin-demote@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertOk()
            ->assertJsonPath('role', RoleSlug::Editor->value);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'role' => RoleSlug::Editor->value,
        ]);
    }

    /** 管理ユーザーを会員ロールへ変更しようとすると 422 */
    public function test_users_update_rejects_backend_user_to_customer_role(): void
    {
        $target = User::factory()->editor()->create([
            'email' => 'no-member-role@example.com',
            'name' => 'Editor Keep',
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => 'Editor Keep',
            'email' => 'no-member-role@example.com',
            'roleId' => $this->roleId(RoleSlug::Customer),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'role' => RoleSlug::Editor->value,
            'email' => 'no-member-role@example.com',
        ]);
    }

    /** 管理者は会員へログイン不可を付けられる */
    public function test_users_update_sets_login_disabled_for_customer_by_admin(): void
    {
        $target = User::factory()->create([
            'email' => 'member-disable@example.com',
            'role' => RoleSlug::Customer->value,
            'login_disabled' => false,
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'member-disable@example.com',
            'roleId' => $this->roleId(RoleSlug::Customer),
            'loginDisabled' => true,
        ])->assertOk()
            ->assertJsonPath('loginDisabled', true);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /** 管理者は編集者へログイン不可を付けられる */
    public function test_users_update_sets_login_disabled_for_editor_by_admin(): void
    {
        $target = User::factory()->editor()->create([
            'email' => 'editor-by-admin@example.com',
            'login_disabled' => false,
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'editor-by-admin@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
            'loginDisabled' => true,
        ])->assertOk()
            ->assertJsonPath('loginDisabled', true);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /** 編集者へログイン不可を付けると loginDisabled が true になる */
    public function test_users_update_sets_login_disabled_for_editor(): void
    {
        $target = User::factory()->editor()->create([
            'email' => 'editor-disable@example.com',
            'login_disabled' => false,
        ]);
        Sanctum::actingAs(User::factory()->superuser()->create());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'editor-disable@example.com',
            'roleId' => $this->roleId(RoleSlug::Editor),
            'loginDisabled' => true,
        ])->assertOk()
            ->assertJsonPath('loginDisabled', true);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => true,
        ]);
    }

    /** スーパーユーザでない管理者は他の管理者ロールへログイン不可を付けられない */
    public function test_users_update_rejects_non_superuser_disabling_admin_user(): void
    {
        $target = User::factory()->admin()->create([
            'email' => 'admin-nodisable@example.com',
            'login_disabled' => false,
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'admin-nodisable@example.com',
            'roleId' => $this->roleId(RoleSlug::Admin),
            'loginDisabled' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['loginDisabled']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => false,
        ]);
    }

    /** 他の管理者はスーパーユーザのパスワードを変更できない */
    public function test_users_update_rejects_other_admin_changing_superuser_password(): void
    {
        $target = User::factory()->superuser()->create([
            'email' => 'super-pw@example.com',
            'password' => Hash::make('old-password'),
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'super-pw@example.com',
            'roleId' => $this->roleId(RoleSlug::Admin),
            'changePassword' => true,
            'password' => 'new-password123',
            'passwordConfirmation' => 'new-password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['user']);

        $target->refresh();
        $this->assertTrue(Hash::check('old-password', $target->password));
    }

    /** スーパーユーザ本人へのログイン不可付与は 422 */
    public function test_users_update_rejects_login_disable_on_superuser(): void
    {
        $target = User::factory()->superuser()->create([
            'email' => 'super-nodisable@example.com',
            'login_disabled' => false,
        ]);
        Sanctum::actingAs($target);

        $this->putJson('/api/admin/users/'.$target->id, [
            'name' => $target->name,
            'email' => 'super-nodisable@example.com',
            'roleId' => $this->roleId(RoleSlug::Admin),
            'loginDisabled' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['loginDisabled']);

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'login_disabled' => false,
        ]);
    }

    /** 空文字の name は null として保存する */
    public function test_users_update_empty_name_becomes_null(): void
    {
        $user = User::factory()->editor()->create([
            'name' => 'Has Name',
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$user->id, [
            'name' => '',
            'email' => $user->email,
            'roleId' => $this->roleId(RoleSlug::Editor),
        ])->assertOk()
            ->assertJsonPath('name', null);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => null,
        ]);
    }

    /** ユーザー更新でパスワード指定時はハッシュを差し替える */
    public function test_users_update_with_password_changes_hash(): void
    {
        $user = User::factory()->editor()->create([
            'password' => Hash::make('old-password'),
        ]);
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/users/'.$user->id, [
            'name' => $user->name,
            'email' => $user->email,
            'roleId' => $this->roleId(RoleSlug::Editor),
            'password' => 'new-password123',
            'passwordConfirmation' => 'new-password123',
        ])->assertOk();

        $user->refresh();
        $this->assertTrue(Hash::check('new-password123', $user->password));
        $this->assertFalse(Hash::check('old-password', $user->password));
    }

    /** パスワード確認不一致は 422 + camelCase キー */
    public function test_users_update_password_mismatch_returns_camel_case_errors(): void
    {
        $user = User::factory()->editor()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->putJson('/api/admin/users/'.$user->id, [
            'name' => $user->name,
            'email' => $user->email,
            'roleId' => $this->roleId(RoleSlug::Editor),
            'password' => 'new-password123',
            'passwordConfirmation' => 'different-password',
        ])->assertUnprocessable();

        $errorKeys = array_keys($response->json('errors'));
        $this->assertContains('password', $errorKeys);
        $this->assertNotContains('password_confirmation', $errorKeys);
    }

    /** changePassword true で password 未入力は 422 + camelCase キー */
    public function test_users_update_change_password_requires_password(): void
    {
        $user = User::factory()->editor()->create([
            'password' => Hash::make('old-password'),
        ]);
        Sanctum::actingAs($this->admin());

        $response = $this->putJson('/api/admin/users/'.$user->id, [
            'name' => $user->name,
            'email' => $user->email,
            'roleId' => $this->roleId(RoleSlug::Editor),
            'changePassword' => true,
            'password' => '',
            'passwordConfirmation' => '',
        ])->assertUnprocessable();

        $errorKeys = array_keys($response->json('errors'));
        $this->assertContains('password', $errorKeys);
        $this->assertNotContains('password_confirmation', $errorKeys);
        $this->assertNotContains('change_password', $errorKeys);

        $user->refresh();
        $this->assertTrue(Hash::check('old-password', $user->password));
    }

    // --- 設定 --------------------------------------------------------------

    /** 設定一覧は SettingResource（key/value/publicVisible/type/options/helpKey）に固定 */
    public function test_settings_index_shape(): void
    {
        Setting::updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'Shocotte', 'public_visible' => true],
        );
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/settings')->assertOk();

        $this->assertSame(
            ['key', 'value', 'publicVisible', 'type', 'options', 'helpKey'],
            array_keys($response->json('0')),
        );
    }

    /** 未登録キー（廃止 admin_default_locale 等）は一覧に含めない */
    public function test_settings_index_excludes_unregistered_keys(): void
    {
        Setting::updateOrCreate(
            ['key' => 'admin_default_locale'],
            ['value' => 'en', 'public_visible' => false],
        );
        (new SettingWriteService)->ensureRegisteredKeysExist();
        Sanctum::actingAs($this->admin());

        $keys = collect($this->getJson('/api/admin/settings')->assertOk()->json())
            ->pluck('key')
            ->all();

        self::assertNotContains('admin_default_locale', $keys);
        self::assertNotContains('adminDefaultLocale', $keys);
    }

    /** 管理一覧の key は camel。Setting.key の snake は出さない */
    public function test_settings_index_exposes_camel_keys_not_column_names(): void
    {
        Setting::updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'Shocotte', 'public_visible' => true],
        );
        Sanctum::actingAs($this->admin());

        $keys = collect($this->getJson('/api/admin/settings')->assertOk()->json())
            ->pluck('key')
            ->all();

        self::assertContains('siteName', $keys);
        self::assertNotContains('site_name', $keys);
    }

    /** 設定一覧GETは不足キーを作成しない */
    public function test_settings_index_has_no_write_side_effect(): void
    {
        Setting::query()->delete();
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/settings')->assertOk();

        self::assertSame(0, Setting::query()->count());
    }

    /** 未登録の公開行は公開APIへ露出しない */
    public function test_public_settings_excludes_unregistered_public_rows(): void
    {
        Setting::query()->create([
            'key' => 'legacy_public_secret',
            'value' => 'secret',
            'public_visible' => true,
        ]);

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonMissingPath('legacyPublicSecret');
    }

    /** editor は設定に 403 */
    public function test_settings_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/settings')->assertForbidden();
    }

    /** active_theme は未作成でも upsert して保存できる */
    public function test_settings_can_update_active_theme(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin);

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'journal'],
        ])->assertOk();

        $this->assertDatabaseHas('settings', [
            'key' => 'active_theme',
            'value' => 'journal',
            'public_visible' => true,
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'settings.updated',
        ]);

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('activeTheme', 'journal');
    }

    /** 公開多言語 OFF 時でも active_theme だけならメール文面の余剰 locale と無関係に通る */
    public function test_settings_active_theme_alone_ok_when_mail_has_extra_locale(): void
    {
        Setting::updateOrCreate(
            ['key' => 'public_i18n_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => 'member_password_reset_email_subject'],
            [
                'value' => json_encode([
                    'ja' => '件名',
                    'en' => 'Subject',
                ], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => ['activeTheme' => 'default'],
        ])->assertOk();

        $this->assertDatabaseHas('settings', [
            'key' => 'active_theme',
            'value' => 'default',
        ]);
    }

    /** 公開多言語 OFF 時に許可外 locale 付きメール文面を再送すると 422 */
    public function test_settings_reject_mail_extra_locale_when_public_i18n_off(): void
    {
        Setting::updateOrCreate(
            ['key' => 'public_i18n_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordResetEmailSubject' => json_encode([
                    'ja' => '件名',
                    'en' => 'Subject',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberPasswordResetEmailSubject']);
    }

    /** 公開多言語 OFF でも既存 en 付きメール文面の再保存は通る */
    public function test_settings_accept_mail_existing_en_when_public_i18n_off(): void
    {
        Setting::updateOrCreate(
            ['key' => 'public_i18n_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        $stored = json_encode(['ja' => '件名', 'en' => 'Subject'], JSON_THROW_ON_ERROR);
        Setting::updateOrCreate(
            ['key' => 'member_password_reset_email_subject'],
            ['value' => $stored, 'public_visible' => false],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordResetEmailSubject' => $stored,
            ],
        ])->assertOk();

        $value = Setting::query()
            ->where('key', 'member_password_reset_email_subject')
            ->value('value');
        $this->assertIsString($value);
        $this->assertSame(
            ['ja' => '件名', 'en' => 'Subject'],
            json_decode($value, true, 512, JSON_THROW_ON_ERROR),
        );
    }

    /** 公開多言語 OFF で主言語のみ再送しても既存 en は消えない */
    public function test_settings_mail_primary_only_resave_keeps_existing_en_when_i18n_off(): void
    {
        Setting::updateOrCreate(
            ['key' => 'public_i18n_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => 'member_password_reset_email_subject'],
            [
                'value' => json_encode(['ja' => '旧件名', 'en' => 'Old subject'], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordResetEmailSubject' => '新件名',
            ],
        ])->assertOk();

        $value = Setting::query()
            ->where('key', 'member_password_reset_email_subject')
            ->value('value');
        $this->assertIsString($value);
        $decoded = json_decode($value, true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame(['ja' => '新件名', 'en' => 'Old subject'], $decoded);
    }

    /** 会員機能キーだけ送れば、メールに en が残っていても 422 にならない */
    public function test_settings_member_toggle_ok_when_mail_has_en_and_i18n_off(): void
    {
        Setting::updateOrCreate(
            ['key' => 'public_i18n_enabled'],
            ['value' => '0', 'public_visible' => true],
        );
        Setting::updateOrCreate(
            ['key' => 'member_password_reset_email_subject'],
            [
                'value' => json_encode(['ja' => '件名', 'en' => 'Subject'], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberEnabled' => '1',
                'memberLoginEnabled' => '1',
            ],
        ])->assertOk();
    }

    /** 旧 top_page_display が残っていてもテーマ保存は通る */
    public function test_settings_theme_save_remaps_legacy_top_page_display(): void
    {
        Setting::updateOrCreate(
            ['key' => 'top_page_display'],
            ['value' => 'site_description', 'public_visible' => true],
        );
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'activeTheme' => 'journal',
                'topPageDisplay' => 'site_description',
            ],
        ])->assertOk();

        $this->assertDatabaseHas('settings', [
            'key' => 'active_theme',
            'value' => 'journal',
        ]);
        $this->assertDatabaseHas('settings', [
            'key' => 'top_page_display',
            'value' => 'sections',
        ]);
    }

    /** 未登録設定キーは黙って無視せず422にする */
    public function test_settings_update_rejects_unknown_key(): void
    {
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => ['siteNmae' => 'typo'],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteNmae']);

        $this->assertDatabaseMissing('settings', ['key' => 'siteNmae']);
    }

    /** Wire の settings マップは camel キーを受理する */
    public function test_settings_update_accepts_camel_map_keys(): void
    {
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => ['siteName' => 'Wire Site'],
        ])->assertOk();

        $this->assertDatabaseHas('settings', [
            'key' => 'site_name',
            'value' => 'Wire Site',
        ]);
    }

    /** snake のマップキーだけなら拒否し、422 キーは camel */
    public function test_settings_update_rejects_snake_map_keys(): void
    {
        Setting::updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'Keep Me', 'public_visible' => true],
        );
        Sanctum::actingAs($this->admin());

        $response = $this->putJson('/api/admin/settings', [
            'settings' => ['site_name' => 'Changed'],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteName']);

        $errorKeys = array_keys($response->json('errors'));
        $this->assertNotContains('settings.site_name', $errorKeys);
        $this->assertDatabaseHas('settings', [
            'key' => 'site_name',
            'value' => 'Keep Me',
        ]);
    }

    /** 設定値は文字列またはnullだけを受け付ける */
    public function test_settings_update_rejects_non_string_value(): void
    {
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/settings', [
            'settings' => ['siteName' => ['invalid']],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteName']);
    }

    // --- フォーム受信 ------------------------------------------------------

    /** 受信一覧は FormSubmissionResource 形状 */
    public function test_form_submissions_index_shape(): void
    {
        FormSubmission::factory()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/form-submissions')->assertOk();

        $this->assertSame(
            ['id', 'formSlug', 'payload', 'labels', 'viewedAt', 'createdAt'],
            array_keys($response->json('data.0')),
        );
    }

    /** 詳細取得で既読になる */
    public function test_form_submission_show_marks_viewed(): void
    {
        $submission = FormSubmission::factory()->create(['viewed_at' => null]);
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/form-submissions/'.$submission->id)->assertOk();

        $this->assertNotNull($submission->fresh()->viewed_at);
    }

    // --- 操作履歴 ----------------------------------------------------------

    /** 履歴一覧は ActivityLogResource 形状で user は id/name のみ */
    public function test_activity_index_shape(): void
    {
        $actor = User::factory()->admin()->create();
        ActivityLog::factory()->create(['user_id' => $actor->id]);
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/admin/activity')->assertOk();

        $this->assertSame(
            ['id', 'action', 'subjectType', 'subjectId', 'createdAt', 'context', 'user'],
            array_keys($response->json('data.0')),
        );
        $this->assertSame(['id', 'name'], array_keys($response->json('data.0.user')));
    }

    // --- 認可（backend ガード） --------------------------------------------

    /** 未ログインは管理 API に 401 */
    public function test_admin_api_requires_auth(): void
    {
        $this->getJson('/api/admin/pages')->assertUnauthorized();
    }

    /** カスタマーは backend ガードで弾かれる */
    public function test_customer_cannot_access_admin_api(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Customer->value]));

        $this->getJson('/api/admin/pages')->assertForbidden();
    }
}
