<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\ThemeReflectStatus;
use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Enums\ThemeReflectPhase;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Support\ProcessAlive;
use DateMalformedStringException;
use DateTimeImmutable;
use DateTimeZone;
use JsonException;
use RuntimeException;

/**
 * テーマ反映状態ファイルの読み書きと排他
 */
final class ThemeReflectStateService
{
    private const string STATUS_RELATIVE = 'theme-reflect/status.json';

    private const string LOCK_RELATIVE = 'theme-reflect/lock';

    private const int STALE_BUFFER_SECONDS = 60;

    /** 成功表示後、状態ファイルを idle に戻すまでの秒数 */
    private const int SUCCESS_IDLE_SECONDS = 90;

    /**
     * 現在の反映状態を返す
     */
    public function current(): ThemeReflectStatus
    {
        return $this->withLockResult(function (): ThemeReflectStatus {
            $this->reconcileStaleRunningUnlocked();
            $this->reconcileStaleSuccessUnlocked();

            return $this->readStatusUnlocked();
        });
    }

    /**
     * 反映中か
     */
    public function isRunning(): bool
    {
        return $this->current()->phase === ThemeReflectPhase::Running;
    }

    /**
     * 反映を running に遷移する
     *
     * @param  ThemeReflectTrigger $trigger 起動契機
     *
     * @throws ThemeReflectAlreadyRunning 既に実行中.
     */
    public function begin(ThemeReflectTrigger $trigger): void
    {
        $this->withLock(function () use ($trigger): void {
            $current = $this->readStatusUnlocked();
            if ($current->phase === ThemeReflectPhase::Running) {
                throw new ThemeReflectAlreadyRunning;
            }

            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: ThemeReflectPhase::Running,
                trigger: $trigger,
                operatorMessageKey: 'ui.settings.themeReflect.running',
                failedStep: null,
                output: '',
                startedAt: $this->nowIso(),
                finishedAt: null,
                workerPid: null,
            ));
        });
    }

    /**
     * バックグラウンド worker の PID を記録する
     *
     * @param  integer $pid プロセス ID
     */
    public function setWorkerPid(int $pid): void
    {
        $this->withLock(function () use ($pid): void {
            $current = $this->readStatusUnlocked();
            if ($current->phase !== ThemeReflectPhase::Running) {
                return;
            }

            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: $current->phase,
                trigger: $current->trigger,
                operatorMessageKey: $current->operatorMessageKey,
                failedStep: $current->failedStep,
                output: $current->output,
                startedAt: $current->startedAt,
                finishedAt: $current->finishedAt,
                workerPid: $pid,
            ));
        });
    }

    /**
     * 反映成功で状態を更新する
     *
     * @param  ThemeReflectTrigger $trigger 起動契機
     * @param  string              $output  ビルドログ末尾
     */
    public function markSuccess(ThemeReflectTrigger $trigger, string $output): void
    {
        $this->withLock(function () use ($trigger, $output): void {
            $startedAt = $this->readStatusUnlocked()->startedAt;
            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: ThemeReflectPhase::Success,
                trigger: $trigger,
                operatorMessageKey: 'ui.settings.themeReflect.success',
                failedStep: null,
                output: $output,
                startedAt: $startedAt,
                finishedAt: $this->nowIso(),
                workerPid: null,
            ));
        });
    }

    /**
     * 反映失敗で状態を更新する
     *
     * @param  ThemeReflectTrigger    $trigger    起動契機
     * @param  ThemeReflectFailedStep $failedStep 失敗段階
     * @param  string                 $messageKey 運用者向け文言キー
     * @param  string                 $output     ビルドログ末尾
     */
    public function markFailed(
        ThemeReflectTrigger $trigger,
        ThemeReflectFailedStep $failedStep,
        string $messageKey,
        string $output,
    ): void {
        $this->withLock(function () use ($trigger, $failedStep, $messageKey, $output): void {
            $startedAt = $this->readStatusUnlocked()->startedAt;
            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: ThemeReflectPhase::Failed,
                trigger: $trigger,
                operatorMessageKey: $messageKey,
                failedStep: $failedStep,
                output: $output,
                startedAt: $startedAt,
                finishedAt: $this->nowIso(),
                workerPid: null,
            ));
        });
    }

    /**
     * ロック下でコールバックを実行する
     *
     * @param  callable(): void $callback ロック中の処理
     */
    private function withLock(callable $callback): void
    {
        $this->withLockResult(function () use ($callback): null {
            $callback();

            return null;
        });
    }

    /**
     * ロック下で値を返す
     *
     * @param  callable(): mixed $callback コールバック
     */
    private function withLockResult(callable $callback): mixed
    {
        $lockPath = $this->lockPath();
        $this->ensureDirectory(dirname($lockPath));

        $handle = fopen($lockPath, 'c+');
        if ($handle === false) {
            throw new RuntimeException('Theme reflect lock file could not be opened.');
        }

        try {
            if (! flock($handle, LOCK_EX)) {
                throw new RuntimeException('Theme reflect lock could not be acquired.');
            }

            return $callback();
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }

    /**
     * 状態ファイルを読む（ロックなし）
     */
    private function readStatusUnlocked(): ThemeReflectStatus
    {
        $path = $this->statusPath();
        if (! is_file($path)) {
            return ThemeReflectStatus::idle();
        }

        $raw = file_get_contents($path);
        if ($raw === false || trim($raw) === '') {
            return ThemeReflectStatus::idle();
        }

        /** @var array<string, mixed>|null $decoded */
        $decoded = json_decode($raw, true);
        if (! is_array($decoded)) {
            return ThemeReflectStatus::idle();
        }

        return $this->hydrate($decoded);
    }

    /**
     * 状態ファイルを書く（ロックなし）
     *
     * @param ThemeReflectStatus $status 反映状態
     *
     * @throws JsonException JSON encode failure.
     */
    private function writeStatusUnlocked(ThemeReflectStatus $status): void
    {
        $path = $this->statusPath();
        $this->ensureDirectory(dirname($path));

        $payload = json_encode([
            'phase' => $status->phase->value,
            'trigger' => $status->trigger?->value,
            'operatorMessageKey' => $status->operatorMessageKey,
            'failedStep' => $status->failedStep?->value,
            'output' => $status->output,
            'startedAt' => $status->startedAt,
            'finishedAt' => $status->finishedAt,
            'workerPid' => $status->workerPid,
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);

        file_put_contents($path, $payload);
    }

    /**
     * JSON 配列から DTO を復元する
     *
     * @param  array<string, mixed> $data 保存済み JSON
     */
    private function hydrate(array $data): ThemeReflectStatus
    {
        $phaseRaw = $data['phase'] ?? ThemeReflectPhase::Idle->value;
        $phase = ThemeReflectPhase::tryFrom((string) $phaseRaw) ?? ThemeReflectPhase::Idle;

        $trigger = null;
        if (isset($data['trigger']) && is_string($data['trigger'])) {
            $trigger = ThemeReflectTrigger::tryFrom($data['trigger']);
        }

        $failedStep = null;
        if (isset($data['failedStep']) && is_string($data['failedStep'])) {
            $failedStep = ThemeReflectFailedStep::tryFrom($data['failedStep']);
        }

        $workerPid = null;
        if (isset($data['workerPid']) && is_numeric($data['workerPid'])) {
            $workerPid = (int) $data['workerPid'];
        }

        return new ThemeReflectStatus(
            phase: $phase,
            trigger: $trigger,
            operatorMessageKey: (string) ($data['operatorMessageKey'] ?? 'ui.settings.themeReflect.idle'),
            failedStep: $failedStep,
            output: (string) ($data['output'] ?? ''),
            startedAt: isset($data['startedAt']) ? (string) $data['startedAt'] : null,
            finishedAt: isset($data['finishedAt']) ? (string) $data['finishedAt'] : null,
            workerPid: $workerPid,
        );
    }

    /**
     * running のまま worker が消えた／期限超過の状態を failed に落とす
     *
     * @throws DateMalformedStringException Invalid timestamp.
     * @throws JsonException                  JSON encode failure.
     */
    private function reconcileStaleRunningUnlocked(): void
    {
        $current = $this->readStatusUnlocked();
        if ($current->phase !== ThemeReflectPhase::Running) {
            return;
        }

        $trigger = $current->trigger ?? ThemeReflectTrigger::Manual;
        $orphanOutput = 'Theme reflect worker is no longer running.';
        $timeoutOutput = 'Theme reflect exceeded the configured time limit.';

        if (
            $current->workerPid !== null
            && ! ProcessAlive::isRunning($current->workerPid)
        ) {
            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: ThemeReflectPhase::Failed,
                trigger: $trigger,
                operatorMessageKey: 'ui.settings.themeReflect.failedOrphan',
                failedStep: ThemeReflectFailedStep::Build,
                output: $orphanOutput,
                startedAt: $current->startedAt,
                finishedAt: $this->nowIso(),
                workerPid: null,
            ));

            return;
        }

        if ($this->isRunningPastDeadline($current)) {
            $this->writeStatusUnlocked(new ThemeReflectStatus(
                phase: ThemeReflectPhase::Failed,
                trigger: $trigger,
                operatorMessageKey: 'ui.settings.themeReflect.failedOrphan',
                failedStep: ThemeReflectFailedStep::Build,
                output: $timeoutOutput,
                startedAt: $current->startedAt,
                finishedAt: $this->nowIso(),
                workerPid: null,
            ));
        }
    }

    /**
     * 古い success を idle に戻す（完了バナーを永続表示しない）
     *
     * @throws DateMalformedStringException Invalid timestamp.
     * @throws JsonException                  JSON encode failure.
     */
    private function reconcileStaleSuccessUnlocked(): void
    {
        $current = $this->readStatusUnlocked();
        if ($current->phase !== ThemeReflectPhase::Success) {
            return;
        }

        if ($this->isFinishedOlderThan($current->finishedAt, self::SUCCESS_IDLE_SECONDS)) {
            $this->writeStatusUnlocked(ThemeReflectStatus::idle());
        }
    }

    /**
     * 完了時刻が指定秒数より前か
     *
     * @param string|null $finishedAt ISO8601
     * @param integer     $seconds    経過秒数
     *
     * @throws DateMalformedStringException Invalid finished timestamp.
     */
    private function isFinishedOlderThan(?string $finishedAt, int $seconds): bool
    {
        if ($finishedAt === null) {
            return true;
        }

        try {
            $finished = new DateTimeImmutable($finishedAt);
        } catch (DateMalformedStringException) {
            return true;
        }

        $threshold = (new DateTimeImmutable(timezone: new DateTimeZone('UTC')))
            ->modify('-'.$seconds.' seconds');

        return $finished < $threshold;
    }

    /**
     * 反映開始から許容時間を超えたか
     *
     * @param ThemeReflectStatus $status 反映状態
     *
     * @throws DateMalformedStringException Invalid started timestamp.
     */
    private function isRunningPastDeadline(ThemeReflectStatus $status): bool
    {
        if ($status->startedAt === null) {
            return true;
        }

        try {
            $startedAt = new DateTimeImmutable($status->startedAt);
        } catch (DateMalformedStringException) {
            return true;
        }

        $buildTimeout = (int) config('shocotte.theme.build_timeout_seconds', 900);
        $restartTimeout = (int) config('shocotte.theme.restart_timeout_seconds', 120);
        $deadlineSeconds = $buildTimeout + $restartTimeout + self::STALE_BUFFER_SECONDS;
        $deadline = $startedAt->modify('+'.$deadlineSeconds.' seconds');

        return $deadline < new DateTimeImmutable(timezone: new DateTimeZone('UTC'));
    }

    /**
     * 状態ファイルの絶対パス
     */
    private function statusPath(): string
    {
        return storage_path('app/'.self::STATUS_RELATIVE);
    }

    /**
     * ロックファイルの絶対パス
     */
    private function lockPath(): string
    {
        return storage_path('app/'.self::LOCK_RELATIVE);
    }

    /**
     * ディレクトリが無ければ作成する
     *
     * @param  string $directory ディレクトリパス
     */
    private function ensureDirectory(string $directory): void
    {
        if (is_dir($directory)) {
            return;
        }

        if (! mkdir($directory, 0775, true) && ! is_dir($directory)) {
            throw new RuntimeException(sprintf('Directory "%s" was not created.', $directory));
        }
    }

    /**
     * 現在時刻の ISO8601 文字列
     *
     * @throws DateMalformedStringException Clock failure.
     */
    private function nowIso(): string
    {
        return (new DateTimeImmutable(timezone: new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s\Z');
    }
}
