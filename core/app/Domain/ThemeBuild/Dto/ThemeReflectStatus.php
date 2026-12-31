<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Dto;

use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Enums\ThemeReflectPhase;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;

/**
 * テーマ反映の状態（storage と API）
 */
final readonly class ThemeReflectStatus
{
    /**
     * @param  ThemeReflectPhase           $phase              進行状態
     * @param  ThemeReflectTrigger|null    $trigger            起動契機
     * @param  string                      $operatorMessageKey 運用者向け文言キー（admin.php）
     * @param  ThemeReflectFailedStep|null $failedStep         失敗段階
     * @param  string                      $output             ビルドログ末尾（復旧用）
     * @param  string|null                 $startedAt          ISO8601
     * @param  string|null                 $finishedAt         ISO8601
     * @param  integer|null                $workerPid          バックグラウンド worker の PID
     */
    public function __construct(
        public ThemeReflectPhase $phase,
        public ?ThemeReflectTrigger $trigger,
        public string $operatorMessageKey,
        public ?ThemeReflectFailedStep $failedStep,
        public string $output,
        public ?string $startedAt,
        public ?string $finishedAt,
        public ?int $workerPid = null,
    ) {}

    /** 待機中の既定状態 */
    public static function idle(): self
    {
        return new self(
            phase: ThemeReflectPhase::Idle,
            trigger: null,
            operatorMessageKey: 'ui.settings.themeReflect.idle',
            failedStep: null,
            output: '',
            startedAt: null,
            finishedAt: null,
        );
    }
}
