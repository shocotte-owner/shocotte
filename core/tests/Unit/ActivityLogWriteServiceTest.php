<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Models\ActivityLog;
use App\Models\Module;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * {@see ActivityLogWriteService} の書き込み契約
 */
final class ActivityLogWriteServiceTest extends TestCase
{
    use RefreshDatabase;

    private ActivityLogWriteService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new ActivityLogWriteService;
    }

    /** 認証ユーザーで 1 件作成される */
    public function test_log_creates_row_for_authenticated_user(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $this->service->log('test.action');

        $row = ActivityLog::query()->first();
        self::assertNotNull($row);
        self::assertSame($user->id, $row->user_id);
        self::assertSame('test.action', $row->action);
    }

    /** subject morph が載る */
    public function test_log_stores_subject_morph(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);
        $page = Page::factory()->create();

        $this->service->log('page.created', $page);

        $row = ActivityLog::query()->where('action', 'page.created')->first();
        self::assertNotNull($row);
        self::assertSame(Page::class, $row->subject_type);
        self::assertSame($page->id, $row->subject_id);
    }

    /** 文字列主キーの subject は morph に載せない（subject_id 整数列と整合） */
    public function test_log_omits_morph_for_string_primary_key_subject(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $module = Module::query()->create([
            'key' => 'rbac',
            'bundled' => false,
            'installed' => true,
            'enabled' => false,
            'archive_path' => null,
            'version' => null,
        ]);

        $this->service->log('module.enabled', $module, ['key' => 'rbac']);

        $row = ActivityLog::query()->where('action', 'module.enabled')->first();
        self::assertNotNull($row);
        self::assertNull($row->subject_type);
        self::assertNull($row->subject_id);
        self::assertSame('rbac', $row->context['key'] ?? null);
    }

    /** clientIp 指定時は IP のみの context になる */
    public function test_log_stores_ip_only_context_when_client_ip_passed(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $this->service->log('test.ip_only', clientIp: '203.0.113.10');

        $row = ActivityLog::query()->where('action', 'test.ip_only')->first();
        self::assertNotNull($row);
        self::assertSame(['ip' => '203.0.113.10'], $row->context);
    }

    /** clientIp 未指定かつ context 無しなら context は null */
    public function test_log_without_client_ip_leaves_context_null(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $this->service->log('test.no_ip');

        $row = ActivityLog::query()->where('action', 'test.no_ip')->first();
        self::assertNotNull($row);
        self::assertNull($row->context);
    }

    /** 呼び出し側が渡した ip は clientIp で上書きしない */
    public function test_log_does_not_override_explicit_context_ip(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $this->service->log(
            'test.custom_ip',
            context: ['ip' => '10.0.0.1'],
            clientIp: '203.0.113.10',
        );

        $row = ActivityLog::query()->where('action', 'test.custom_ip')->first();
        self::assertNotNull($row);
        self::assertSame('10.0.0.1', $row->context['ip'] ?? null);
    }
}
