<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeImport\Enums\ThemeImportCliPrefix;
use App\Domain\ThemeImport\Services\ThemeTopLayoutArchiveService;
use App\Enums\TopSectionsSettingKey;
use App\Models\Media;
use App\Models\Setting;
use App\Models\ThemeTopLayoutArchive;
use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** テーマ HTML 取り込み API */
final class ThemeImportApiTest extends TestCase
{
    use RefreshDatabase;

    private const string LAYOUT_SHELL_FIXTURE = <<<'HTML'
<div class="theme-e2e-import flex min-h-screen flex-col">
  <header>
    <a data-shocotte-slot="site-name" class="font-bold">Site</a>
    <div data-shocotte-slot="user-menu"></div>
    <div data-shocotte-slot="nav"></div>
  </header>
  <main data-shocotte-slot="children"></main>
  <footer data-shocotte-slot="footer"></footer>
</div>
HTML;

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    /** 管理者 + モック成功コマンドで取り込みできる */
    public function test_admin_can_run_theme_import_with_mock_command(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('exitCode', 0)
            ->assertJsonPath('warnings', [])
            ->assertJsonCount(19, 'fallbackPages');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 取込成功時の警告は翻訳して返し、success のまま */
    public function test_theme_import_returns_translated_warnings_on_success(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatPrintsWarning([
                'code' => 'font.not_in_google_fonts',
                'family' => 'Not A Real Font',
            ]),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath(
                'warnings.0',
                'フォント「Not A Real Font」は取り込みで読み込めませんでした。公開サイトは部品 HTML の font-sans 指定のまま出します。',
            );

        LocalDirectory::removeRecursively($webPath);
    }

    /** 編集者は 403 */
    public function test_theme_import_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])->assertForbidden();
    }

    /** web パス未設定時は 422 */
    public function test_theme_import_rejects_when_web_path_missing(): void
    {
        config(['shocotte.theme.web_path' => '/path/does/not/exist-shocotte']);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])->assertUnprocessable();
    }

    /** 不正 slug は camelCase errors で 422 */
    public function test_theme_import_rejects_invalid_slug(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $response = $this->postThemeImport([
            'slug' => 'Bad-Slug',
            'parts' => $this->minimumImportFiles('bad-slug'),
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 既存テーマディレクトリは上書き禁止で 422 */
    public function test_theme_import_rejects_existing_theme_directory(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $themeDir = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.'existing-theme';
        mkdir($themeDir, 0777, true);

        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'existing-theme',
            'parts' => $this->minimumImportFiles('existing-theme'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        self::assertSame(0, ThemeTopLayoutArchive::query()->count());

        LocalDirectory::removeRecursively($webPath);
    }

    /** 未知 HTML ファイル名は 422 */
    public function test_theme_import_rejects_unknown_html_filename(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                $this->manifestUpload(),
                UploadedFile::fake()->createWithContent(
                    'unknown-file.html',
                    '<div></div>',
                ),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts.1']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 未知の会員 HTML ファイル名は 422 */
    public function test_theme_import_rejects_unknown_member_html_filename(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                $this->manifestUpload(),
                UploadedFile::fake()->createWithContent(
                    'page.member-unknown.html',
                    '<div></div>',
                ),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts.1']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 会員部品が無くても取り込みは成功する */
    public function test_theme_import_succeeds_without_member_parts(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->publicPageImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('fallbackPages', [
                'memberLogin',
                'memberRegister',
                'memberForgotPassword',
                'memberResetPassword',
                'memberAccount',
                'ecProductList',
                'ecProductDetail',
                'ecCart',
                'ecCheckout',
                'ecOrderComplete',
                'ecOrderHistory',
                'ecOrderDetail',
            ]);

        LocalDirectory::removeRecursively($webPath);
    }

    /** manifest.media に列挙したテーマメディアを受理する */
    public function test_theme_import_accepts_media_listed_in_manifest(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode([
                        'slug' => 'e2e-api-import',
                        'name' => 'E2E Import',
                        'media' => ['media/hero.png'],
                    ], JSON_THROW_ON_ERROR),
                ),
                $this->layoutShellUpload(),
                UploadedFile::fake()->image('media/hero.png'),
            ],
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * 取込 media を CMS Media 化し、TOP アーカイブ内の /themes/... を Media URL へ直す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_ingests_media_and_rewrites_top_section_urls(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>ライブ</p>');
        $extracted = $this->htmlSectionsJson(
            'imported-html-1',
            '<img src="/themes/e2e-api-import/media/hero.png" alt="">',
        );
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatPrintsTopSections($extracted),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode([
                        'slug' => 'e2e-api-import',
                        'name' => 'E2E Import',
                        'media' => ['media/hero.png'],
                    ], JSON_THROW_ON_ERROR),
                ),
                $this->layoutShellUpload(),
                UploadedFile::fake()->image('media/hero.png'),
            ],
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('media', ['original_name' => 'hero.png']);
        $media = Media::query()->where('original_name', 'hero.png')->firstOrFail();
        $storageUrl = '/storage/'.$media->path;

        $imported = $this->topLayoutArchive()->find('e2e-api-import');
        $this->assertNotNull($imported);
        $this->assertStringContainsString($storageUrl, $imported->topSections);
        $this->assertStringNotContainsString(
            '/themes/e2e-api-import/media/hero.png',
            $imported->topSections,
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** partsPaths があれば basename だけのアップロードでも media を受理する */
    public function test_theme_import_accepts_media_via_parts_paths(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode([
                        'slug' => 'e2e-api-import',
                        'name' => 'E2E Import',
                        'media' => ['media/hero.png'],
                    ], JSON_THROW_ON_ERROR),
                ),
                $this->layoutShellUpload(),
                UploadedFile::fake()->image('hero.png'),
            ],
            'partsPaths' => [
                'theme.import.meta.json',
                'layout.shell.html',
                'media/hero.png',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        LocalDirectory::removeRecursively($webPath);
    }

    /** manifest.media にあるのにファイルが無いと 422 */
    public function test_theme_import_rejects_missing_manifest_media_file(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode([
                        'slug' => 'e2e-api-import',
                        'name' => 'E2E Import',
                        'media' => ['media/hero.png'],
                    ], JSON_THROW_ON_ERROR),
                ),
                $this->layoutShellUpload(),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** layout.shell 欠如は 422 */
    public function test_theme_import_rejects_missing_layout_shell(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => [
                $this->manifestUpload(),
                UploadedFile::fake()->createWithContent(
                    'page.home.html',
                    '<section data-shocotte-slot="hero"></section>',
                ),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** import 失敗時は violations を返す */
    public function test_theme_import_returns_violations_on_command_failure(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatFailsWithViolation([
                'code' => 'import.no_recognized_parts',
            ]),
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonFragment([
                '入力フォルダに認識できる部品 HTML がありません。',
            ]);

        LocalDirectory::removeRecursively($webPath);
    }

    /** violation は Admin locale で翻訳される */
    public function test_theme_import_violations_follow_admin_locale(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatFailsWithViolation([
                'code' => 'list_map.empty_template',
                'fileName' => 'page.article-list.html',
                'slotId' => 'articles',
            ]),
        ]);

        $admin = $this->admin();
        $admin->forceFill(['admin_locale' => 'en'])->save();
        Sanctum::actingAs($admin);

        $response = $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertUnprocessable();

        self::assertStringContainsString(
            'data-shocotte-slot="articles" requires at least one direct',
            (string) $response->json('violations.0'),
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** メタファイル欠如は 422 */
    public function test_theme_import_rejects_missing_manifest(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'parts' => [
                $this->layoutShellUpload(),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** フォーム slug とメタファイル slug の不一致は 422 */
    public function test_theme_import_rejects_slug_mismatch_with_manifest(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'other-slug',
            'parts' => $this->minimumImportFiles('e2e-api-import'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** slug 省略時はメタファイルから識別子を読み込む */
    public function test_theme_import_reads_slug_from_manifest_when_form_slug_omitted(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'parts' => $this->minimumImportFiles('manifest-only-slug'),
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 公開ページ 8 + 会員 5 + EC 7 を揃えた取り込みでは fallbackPages は空 */
    public function test_theme_import_reports_empty_fallback_pages_when_all_parts_provided(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->fullImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('fallbackPages', []);

        LocalDirectory::removeRecursively($webPath);
    }

    /** layout のみの部分取込では fallbackPages を返す */
    public function test_theme_import_reports_fallback_pages_for_partial_upload(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'true',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'partial-import',
            'parts' => $this->minimumImportFiles('partial-import'),
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('fallbackPages', [
                'home',
                'articleList',
                'articleDetail',
                'staticPage',
                'articlesHub',
                'formPage',
                'topPage',
                'memberLogin',
                'memberRegister',
                'memberForgotPassword',
                'memberResetPassword',
                'memberAccount',
                'ecProductList',
                'ecProductDetail',
                'ecCart',
                'ecCheckout',
                'ecOrderComplete',
                'ecOrderHistory',
                'ecOrderDetail',
            ]);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 失敗時は fallbackPages を返さない */
    public function test_theme_import_omits_fallback_pages_on_failure(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatFailsWithViolation([
                'code' => 'import.no_recognized_parts',
            ]),
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('fallbackPages', []);

        LocalDirectory::removeRecursively($webPath);
    }

    /** registry 再生成失敗時は取込失敗とし、テーマ dir を残さない */
    public function test_theme_import_registry_failure_rolls_back_theme_directory(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $slug = 'e2e-api-import';
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatCreatesThemePackage($slug),
            'shocotte.theme.import_registry_command' => 'sh -c "echo registry failed >&2; exit 1"',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => $this->minimumImportFiles($slug),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonFragment([
                'テーマ一覧の更新に失敗しました。設定画面から「更新を再実行」をお試しください。',
            ]);

        self::assertDirectoryDoesNotExist($this->themeDirectoryPath($webPath, $slug));
        self::assertNull($this->topLayoutArchive()->find($slug));

        LocalDirectory::removeRecursively($webPath);
    }

    /** registry 失敗時も既存 CMS Media は削除しない */
    public function test_theme_import_registry_failure_does_not_remove_existing_media(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $slug = 'e2e-api-import';
        Media::factory()->create([
            'original_name' => 'hero.png',
            'path' => 'media/hero.png',
        ]);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatCreatesThemePackage($slug),
            'shocotte.theme.import_registry_command' => 'sh -c "echo registry failed >&2; exit 1"',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => $this->minimumImportFiles($slug),
        ])->assertUnprocessable();

        $this->assertDatabaseHas('media', ['original_name' => 'hero.png']);

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * メディア取込失敗時はテーマ dir を取り消し、Media は残す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_media_ingest_failure_rolls_back_theme_directory(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $slug = 'e2e-api-import';
        Media::factory()->create([
            'original_name' => 'keep.png',
            'path' => 'media/keep.png',
        ]);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => 'mkdir -p src/themes/{slug} && rm -f {input}/media/hero.png && exit 0',
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode([
                        'slug' => $slug,
                        'name' => 'E2E Import',
                        'media' => ['media/hero.png'],
                    ], JSON_THROW_ON_ERROR),
                ),
                $this->layoutShellUpload(),
                UploadedFile::fake()->image('media/hero.png'),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonFragment(['Theme media file missing for CMS ingest: media/hero.png']);

        self::assertDirectoryDoesNotExist($this->themeDirectoryPath($webPath, $slug));
        self::assertNull($this->topLayoutArchive()->find($slug));
        $this->assertDatabaseHas('media', ['original_name' => 'keep.png']);

        LocalDirectory::removeRecursively($webPath);
    }

    /** registry 失敗後は同一 slug で再取込できる */
    public function test_theme_import_can_retry_same_slug_after_registry_failure(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $slug = 'e2e-api-import';
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatCreatesThemePackage($slug),
            'shocotte.theme.import_registry_command' => 'sh -c "echo registry failed >&2; exit 1"',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => $this->minimumImportFiles($slug),
        ])->assertUnprocessable();

        config(['shocotte.theme.import_registry_command' => 'true']);

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => $this->minimumImportFiles($slug),
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        self::assertDirectoryExists($this->themeDirectoryPath($webPath, $slug));

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * 取込成功でもライブ top_sections は変わらず、現行テーマと新規 slug へアーカイブする
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_archives_extracted_sections_without_changing_live(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>ライブ本文</p>');
        $extracted = $this->htmlSectionsJson('imported-html-1', '<section class="py-16">取込</section>');
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatPrintsTopSections($extracted),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        self::assertSame($live, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertSame('default', $this->liveSettingByKey('active_theme'));

        $current = $this->topLayoutArchive()->find('default');
        $this->assertNotNull($current);
        self::assertSame($live, $current->topSections);

        $imported = $this->topLayoutArchive()->find('e2e-api-import');
        $this->assertNotNull($imported);
        self::assertSame($extracted, $imported->topSections);

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * CLI がプレフィックス直後で改行した JSON でもアーカイブできる
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_archives_pretty_printed_top_sections_json(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>ライブ本文</p>');
        $extracted = $this->htmlSectionsJson('imported-html-1', '<section class="py-16">取込</section>');
        $pretty = json_encode(
            json_decode($extracted, true, 512, JSON_THROW_ON_ERROR),
            JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE,
        );
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatPrintsTopSections($pretty),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertOk()
            ->assertJsonPath('success', true);

        self::assertSame($live, $this->liveSetting(TopSectionsSettingKey::Sections));
        $imported = $this->topLayoutArchive()->find('e2e-api-import');
        $this->assertNotNull($imported);
        self::assertSame($pretty, $imported->topSections);

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * 切れた JSON は空アーカイブに落とさず 422 にする
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_rejects_truncated_top_sections_json(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>残す</p>');
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        $slug = 'e2e-api-import';
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatCreatesThemePackage($slug, '['),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => $slug,
            'parts' => $this->minimumImportFiles($slug),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts']);

        self::assertSame($live, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertNull($this->topLayoutArchive()->find($slug));
        self::assertDirectoryDoesNotExist($this->themeDirectoryPath($webPath, $slug));

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * hero 行は取込アーカイブに書けない。ライブも変えない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_rejects_hero_top_sections_without_changing_live(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>残す</p>');
        $hero = json_encode([
            ['id' => 'hero-1', 'type' => 'hero', 'bodyHtml' => '<p>x</p>'],
        ], JSON_THROW_ON_ERROR);
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatPrintsTopSections($hero),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['parts']);

        self::assertSame($live, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertNull($this->topLayoutArchive()->find('e2e-api-import'));

        LocalDirectory::removeRecursively($webPath);
    }

    /**
     * CLI 失敗時は新規 slug のアーカイブを書かずライブも変えない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_theme_import_failure_does_not_write_new_slug_archive(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $live = $this->htmlSectionsJson('live-html', '<p>失敗前</p>');
        $this->prepareSettings();
        $this->writeLiveTopSections($live);

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.import_command' => $this->importCommandThatFailsWithViolation([
                'code' => 'import.no_recognized_parts',
            ]),
            'shocotte.theme.import_registry_command' => 'true',
        ]);

        Sanctum::actingAs($this->admin());

        $this->postThemeImport([
            'slug' => 'e2e-api-import',
            'parts' => $this->minimumImportFiles(),
        ])->assertUnprocessable();

        self::assertSame($live, $this->liveSetting(TopSectionsSettingKey::Sections));
        self::assertNull($this->topLayoutArchive()->find('e2e-api-import'));

        LocalDirectory::removeRecursively($webPath);
    }

    /** layout.shell.html の UploadedFile を作る */
    private function layoutShellUpload(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            'layout.shell.html',
            self::LAYOUT_SHELL_FIXTURE,
        );
    }

    /**
     * import CLI が violation 付きで失敗するモックコマンドを返す
     *
     * @param array<string, string> $payload Violation ペイロード（code 必須）
     *
     * @throws JsonException JSON encode failed.
     */
    private function importCommandThatFailsWithViolation(array $payload): string
    {
        $line = 'error: '.ThemeImportCliPrefix::Violation->value.json_encode($payload, JSON_THROW_ON_ERROR);
        $script = sprintf("printf '%%s\\n' %s >&2; exit 1", escapeshellarg($line));

        return 'sh -c '.escapeshellarg($script);
    }

    /**
     * SHOCOTTE_WARNING を stdout に出して成功するモックコマンド
     *
     * @param  array<string, string> $payload 警告 JSON
     *
     * @throws JsonException JSON encode failed.
     */
    private function importCommandThatPrintsWarning(array $payload): string
    {
        $line = ThemeImportCliPrefix::Warning->value.json_encode($payload, JSON_THROW_ON_ERROR);
        $script = sprintf("printf '%%s\\n' %s; exit 0", escapeshellarg($line));

        return 'sh -c '.escapeshellarg($script);
    }

    /**
     * theme.import.meta.json の UploadedFile を作る
     *
     * @param string $slug テーマ識別子
     * @param string $name 表示名
     */
    private function manifestUpload(string $slug = 'e2e-api-import', string $name = 'E2E Import'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            'theme.import.meta.json',
            json_encode([
                'slug' => $slug,
                'name' => $name,
            ], JSON_THROW_ON_ERROR),
        );
    }

    /**
     * 取り込みに必要な最小ファイルセット
     *
     * @param string $slug テーマ識別子
     * @return list<UploadedFile>
     *
     * @throws JsonException JSON encode failed.
     */
    private function minimumImportFiles(string $slug = 'e2e-api-import'): array
    {
        return [
            $this->manifestUpload($slug),
            $this->layoutShellUpload(),
        ];
    }

    /**
     * カタログ全部品のファイルセット
     *
     * @param string $slug テーマ識別子
     * @return list<UploadedFile>
     *
     * @throws JsonException JSON encode failed.
     */
    private function fullImportFiles(string $slug = 'e2e-api-import'): array
    {
        return $this->htmlPartUploads($slug, [
            'layout.shell.html',
            'page.home.html',
            'page.article-list.html',
            'page.article-detail.html',
            'page.static.html',
            'page.articles-hub.html',
            'page.form.html',
            'page.top.html',
            'page.member-login.html',
            'page.member-register.html',
            'page.member-forgot-password.html',
            'page.member-reset-password.html',
            'page.member-account.html',
            'page.ec-product-list.html',
            'page.ec-product-detail.html',
            'page.ec-cart.html',
            'page.ec-checkout.html',
            'page.ec-order-complete.html',
            'page.ec-order-history.html',
            'page.ec-order-detail.html',
        ]);
    }

    /**
     * 公開ページ部品のみ（会員部品なし）
     *
     * @param string $slug テーマ識別子
     * @return list<UploadedFile>
     *
     * @throws JsonException JSON encode failed.
     */
    private function publicPageImportFiles(string $slug = 'e2e-api-import'): array
    {
        return $this->htmlPartUploads($slug, [
            'layout.shell.html',
            'page.home.html',
            'page.article-list.html',
            'page.article-detail.html',
            'page.static.html',
            'page.articles-hub.html',
            'page.form.html',
            'page.top.html',
        ]);
    }

    /**
     * メタ + 部品 HTML の UploadedFile 一覧
     *
     * @param  string       $slug      テーマ識別子
     * @param  list<string> $partNames 部品 HTML ファイル名
     * @return list<UploadedFile>
     *
     * @throws JsonException JSON encode failed.
     */
    private function htmlPartUploads(string $slug, array $partNames): array
    {
        return [
            $this->manifestUpload($slug),
            ...array_map(
                static fn (string $fileName): UploadedFile => UploadedFile::fake()->createWithContent(
                    $fileName,
                    '<div></div>',
                ),
                $partNames,
            ),
        ];
    }

    /**
     * multipart 取り込み API を JSON 応答で POST する
     *
     * @param  array<string, mixed> $data フォームデータ
     */
    private function postThemeImport(array $data): TestResponse
    {
        return $this->withHeaders(['Accept' => 'application/json'])
            ->post('/api/admin/settings/theme-import', $data);
    }

    /** テスト用の一時 web ディレクトリを作る */
    private function makeTemporaryWebDirectory(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-import-'.uniqid('', true);
        mkdir($path);

        return $path;
    }

    /**
     * SHOCOTTE_TOP_SECTIONS を stdout に出して成功するモックコマンド
     *
     * @param string $json TOP sections JSON
     */
    private function importCommandThatPrintsTopSections(string $json): string
    {
        return $this->importCommandThatCreatesThemePackage('e2e-api-import', $json);
    }

    /**
     * テーマ dir を作り、任意で TOP sections 行を stdout へ出すモック CLI
     *
     * @param string      $slug テーマ slug
     * @param string|null $json TOP sections JSON（省略可）
     */
    private function importCommandThatCreatesThemePackage(string $slug, ?string $json = null): string
    {
        $commands = [sprintf('mkdir -p src/themes/%s', $slug)];
        if ($json !== null) {
            $line = ThemeImportCliPrefix::TopSections->value.$json;
            $commands[] = sprintf("printf '%%s\\n' %s", escapeshellarg($line));
        }
        $commands[] = 'exit 0';

        return 'sh -c '.escapeshellarg(implode(' && ', $commands));
    }

    /**
     * 取込 slug の themes ディレクトリパス
     *
     * @param string $webPath Web ルート
     * @param string $slug    テーマ slug
     */
    private function themeDirectoryPath(string $webPath, string $slug): string
    {
        return $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
    }

    /** 登録済み設定キーを保証する */
    private function prepareSettings(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * ライブ top_sections を書く
     *
     * @param string $sectionsJson TOP sections JSON
     */
    private function writeLiveTopSections(string $sectionsJson): void
    {
        (new SettingWriteService)->saveValues([
            TopSectionsSettingKey::Sections->value => $sectionsJson,
        ]);
    }

    /**
     * ライブ TOP 設定値
     *
     * @param TopSectionsSettingKey $key 設定キー
     */
    private function liveSetting(TopSectionsSettingKey $key): ?string
    {
        return $this->liveSettingByKey($key->value);
    }

    /**
     * ライブ設定値
     *
     * @param string $key 設定キー
     */
    private function liveSettingByKey(string $key): ?string
    {
        $value = Setting::query()->where('key', $key)->value('value');

        return $value === null ? null : (string) $value;
    }

    /**
     * html 1 件の JSON
     *
     * @param  string $id       セクション ID
     * @param  string $bodyHtml 本文
     *
     * @throws JsonException JSON encode failed.
     */
    private function htmlSectionsJson(string $id, string $bodyHtml): string
    {
        return json_encode([
            ['id' => $id, 'type' => 'html', 'bodyHtml' => $bodyHtml],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /** アーカイブ Service */
    private function topLayoutArchive(): ThemeTopLayoutArchiveService
    {
        return new ThemeTopLayoutArchiveService(
            new SettingReadService,
            new SettingWriteService,
            app(TopSectionsService::class),
        );
    }
}
