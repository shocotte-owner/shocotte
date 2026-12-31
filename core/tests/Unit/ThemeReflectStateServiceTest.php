<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Enums\ThemeReflectPhase;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Domain\ThemeBuild\Services\ThemeReflectStateService;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** ThemeReflectStateService の単体テスト */
final class ThemeReflectStateServiceTest extends TestCase
{
    private ThemeReflectStateService $service;

    /** 各テスト前に状態ファイルを掃除する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new ThemeReflectStateService;
        $this->resetThemeReflectStorage();
    }

    /** 初期状態は idle */
    #[Test]
    public function test_current_is_idle_by_default(): void
    {
        $status = $this->service->current();

        $this->assertSame(ThemeReflectPhase::Idle, $status->phase);
        $this->assertNull($status->trigger);
    }

    /** begin で running に遷移する */
    #[Test]
    public function test_begin_sets_running_phase(): void
    {
        $this->service->begin(ThemeReflectTrigger::Delete);

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Running, $status->phase);
        $this->assertSame(ThemeReflectTrigger::Delete, $status->trigger);
    }

    /** running 中の begin は拒否する */
    #[Test]
    public function test_begin_rejects_when_already_running(): void
    {
        $this->service->begin(ThemeReflectTrigger::Import);

        $this->expectException(ThemeReflectAlreadyRunning::class);
        $this->service->begin(ThemeReflectTrigger::Manual);
    }

    /** 成功後は success に遷移する */
    #[Test]
    public function test_mark_success_updates_phase(): void
    {
        $this->service->begin(ThemeReflectTrigger::Manual);
        $this->service->markSuccess(ThemeReflectTrigger::Manual, 'ok');

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Success, $status->phase);
        $this->assertSame('ok', $status->output);
    }

    /** 失敗後は failed に遷移する */
    #[Test]
    public function test_mark_failed_updates_phase(): void
    {
        $this->service->begin(ThemeReflectTrigger::Delete);
        $this->service->markFailed(
            ThemeReflectTrigger::Delete,
            ThemeReflectFailedStep::Build,
            'ui.settings.themeReflect.failedBuild',
            'err',
        );

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Failed, $status->phase);
        $this->assertSame('err', $status->output);
    }

    /** worker PID が消えた running は failed に落とす */
    #[Test]
    public function test_current_marks_orphan_running_as_failed(): void
    {
        $this->service->begin(ThemeReflectTrigger::Import);
        $this->service->setWorkerPid(999999);

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Failed, $status->phase);
        $this->assertSame(
            'ui.settings.themeReflect.failedOrphan',
            $status->operatorMessageKey,
        );
    }

    /** 期限超過の running は failed に落とす */
    #[Test]
    public function test_current_marks_stale_running_as_failed(): void
    {
        config(['shocotte.theme.build_timeout_seconds' => 1,
            'shocotte.theme.restart_timeout_seconds' => 0,
        ]);

        $path = storage_path('app/theme-reflect/status.json');
        $this->service->begin(ThemeReflectTrigger::Delete);
        file_put_contents($path, json_encode([
            'phase' => 'running',
            'trigger' => 'delete',
            'operatorMessageKey' => 'ui.settings.themeReflect.running',
            'failedStep' => null,
            'output' => '',
            'startedAt' => '2000-01-01T00:00:00Z',
            'finishedAt' => null,
            'workerPid' => null,
        ], JSON_THROW_ON_ERROR));

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Failed, $status->phase);
        $this->assertSame(
            'ui.settings.themeReflect.failedOrphan',
            $status->operatorMessageKey,
        );
    }

    /** 古い success は idle に戻す */
    #[Test]
    public function test_current_clears_stale_success_to_idle(): void
    {
        $path = storage_path('app/theme-reflect/status.json');
        $this->service->begin(ThemeReflectTrigger::Manual);
        $this->service->markSuccess(ThemeReflectTrigger::Manual, 'ok');
        file_put_contents($path, json_encode([
            'phase' => 'success',
            'trigger' => 'manual',
            'operatorMessageKey' => 'ui.settings.themeReflect.success',
            'failedStep' => null,
            'output' => 'ok',
            'startedAt' => '2000-01-01T00:00:00Z',
            'finishedAt' => '2000-01-01T00:00:01Z',
            'workerPid' => null,
        ], JSON_THROW_ON_ERROR));

        $status = $this->service->current();
        $this->assertSame(ThemeReflectPhase::Idle, $status->phase);
    }
}
