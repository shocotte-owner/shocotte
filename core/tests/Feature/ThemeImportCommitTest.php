<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\ThemeTopLayoutArchive;
use App\Models\User;
use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ThemeBuildFixture;
use Tests\TestCase;

/**
 * 検証を通った取込だけを稼働用ソースへ確定する
 */
final class ThemeImportCommitTest extends TestCase
{
    use RefreshDatabase;

    private const string SLUG = 'verified-theme';

    private const string LIVE_TOP = '[{"id":"live","type":"html","bodyHtml":"<p>Live TOP</p>"}]';

    /** 本番の npm run build と同じく、検証後にだけ確定するコマンド */
    private const string PUBLIC_BUILD = 'node build.cjs \'[0,0,"flex"]\' && node -e \'process.exit(0)\' run build';

    private string $webPath;

    /** 既存テーマと現在の TOP、公開中の成果物を用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->webPath = sys_get_temp_dir().'/shocotte-import-commit-'.uniqid('', true);
        ThemeBuildFixture::create(ThemeWebPath::resolve(), $this->webPath);
        mkdir($this->webPath.'/src/themes/default', 0700, true);
        mkdir($this->webPath.'/.next', 0700);
        file_put_contents($this->webPath.'/src/themes/default/keep.txt', 'existing-theme');
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live-build');
        file_put_contents($this->webPath.'/src/registry.generated.ts', '// live registry');
        file_put_contents($this->webPath.'/import.cjs', <<<'JS'
const { mkdirSync, writeFileSync } = require('node:fs');
const [exitCode] = JSON.parse(process.argv[2]);
const slug = process.argv[3];
const theme = `src/themes/${slug}`;
mkdirSync(theme, { recursive: true });
writeFileSync(`${theme}/index.ts`, 'export const imported = true;\n');
writeFileSync(`${theme}/theme.meta.ts`, 'export const meta = {};\n');
writeFileSync(`${theme}/tokens.css`, '');
writeFileSync(`${theme}/cms-html-source.ts`, 'export const cmsHtmlSource = `<div class="flex"></div>`;\n');
console.log('SHOCOTTE_TOP_SECTIONS:[{"id":"imported","type":"html","bodyHtml":"<p>Candidate TOP</p>"}]');
process.exit(exitCode);
JS);
        Setting::query()->updateOrCreate(
            ['key' => 'top_sections'],
            ['value' => self::LIVE_TOP, 'public_visible' => true],
        );
        Setting::query()->updateOrCreate(
            ['key' => 'active_theme'],
            ['value' => 'default', 'public_visible' => true],
        );
        config(['shocotte.theme.web_path' => $this->webPath,
            'shocotte.theme.import_command' => 'node import.cjs \'[0,0]\' {slug} {input}',
            'shocotte.theme.import_registry_command' => 'node -e \'require("node:fs").writeFileSync("src/registry.generated.ts","// committed registry\\n")\'',
            'shocotte.theme.build_command' => self::PUBLIC_BUILD,
            'shocotte.theme.restart_command' => 'exit 1',
            'shocotte.theme.reflect_sync' => true,
            'shocotte.theme.build_timeout_seconds' => 30,
        ]);
    }

    /** テスト用 Web だけを削除する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /**
     * 検証成功後にテーマを確定し、現在の TOP と公開中の成果物は残す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_import_api_commits_a_verified_theme_without_replacing_the_live_top(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postImport()
            ->assertOk()
            ->assertJsonPath('success', true);

        self::assertSame("export const imported = true;\n", file_get_contents($this->webPath.'/src/themes/'.self::SLUG.'/index.ts'));
        self::assertSame('existing-theme', file_get_contents($this->webPath.'/src/themes/default/keep.txt'));
        self::assertSame(self::LIVE_TOP, Setting::query()->where('key', 'top_sections')->value('value'));
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertSame('// committed registry'."\n", file_get_contents($this->webPath.'/src/registry.generated.ts'));
        $archive = ThemeTopLayoutArchive::query()->where('theme_slug', self::SLUG)->first();
        self::assertNotNull($archive);
        self::assertStringContainsString('Candidate TOP', (string) json_encode($archive->payload, JSON_THROW_ON_ERROR));
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*') ?: []);
    }

    /**
     * 生成 CSS に無い class は確定せず、既存テーマと現在の TOP を残す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_import_api_keeps_existing_theme_and_live_top_when_verification_fails(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"grid"]\' && node -e \'process.exit(0)\' run build']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postImport()->assertUnprocessable()->assertJsonPath('success', false);

        self::assertDirectoryDoesNotExist($this->webPath.'/src/themes/'.self::SLUG);
        self::assertSame('existing-theme', file_get_contents($this->webPath.'/src/themes/default/keep.txt'));
        self::assertSame(self::LIVE_TOP, Setting::query()->where('key', 'top_sections')->value('value'));
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertSame('// live registry', file_get_contents($this->webPath.'/src/registry.generated.ts'));
        self::assertNull(ThemeTopLayoutArchive::query()->where('theme_slug', self::SLUG)->first());
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*') ?: []);
    }

    /**
     * 管理画面の取込 API を呼ぶ
     *
     * @throws JsonException JSON encode failed.
     */
    private function postImport(): TestResponse
    {
        return $this->withHeaders(['Accept' => 'application/json'])->post('/api/admin/settings/theme-import', [
            'slug' => self::SLUG,
            'parts' => [
                UploadedFile::fake()->createWithContent(
                    'theme.import.meta.json',
                    json_encode(['slug' => self::SLUG, 'name' => 'Verified'], JSON_THROW_ON_ERROR),
                ),
                UploadedFile::fake()->createWithContent('layout.shell.html', '<div></div>'),
            ],
        ]);
    }
}
