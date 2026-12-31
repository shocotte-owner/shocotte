<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Domain\ThemeBuild\Actions\RunThemeReflectAction;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use Illuminate\Console\Command;
use Throwable;

/**
 * テーマ反映ビルドをバックグラウンドで実行する
 */
final class ShocotteThemeReflectRunCommand extends Command
{
    protected $signature = 'shocotte:theme-reflect-run {--trigger=manual : delete, import, or manual}';

    protected $description = 'Run theme reflect build and update public site artifacts';

    /**
     * @param  RunThemeReflectAction $reflect 反映実行
     */
    public function handle(RunThemeReflectAction $reflect): int
    {
        $triggerRaw = $this->option('trigger');
        if (! is_string($triggerRaw)) {
            $this->error('Invalid trigger');

            return self::FAILURE;
        }

        $trigger = ThemeReflectTrigger::tryFrom($triggerRaw);
        if ($trigger === null) {
            $this->error('Invalid trigger: '.$triggerRaw);

            return self::FAILURE;
        }

        try {
            $result = $reflect->execute($trigger);
        } catch (ThemeBuildNotConfigured $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        } catch (Throwable $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        if (! $result->success) {
            $this->error('Theme reflect build failed.');

            return self::FAILURE;
        }

        $this->info('Theme reflect completed.');

        return self::SUCCESS;
    }
}
