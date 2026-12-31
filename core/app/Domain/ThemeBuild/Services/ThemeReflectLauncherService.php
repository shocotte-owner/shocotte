<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Artisan;

/**
 * テーマ反映の起動（同期 / HTTP 応答後）
 */
final class ThemeReflectLauncherService
{
    /**
     * 反映を起動する
     *
     * 既定は HTTP レスポンス送信後（`App::terminating`）に同一 PHP ワーカーで実行する。
     * 子プロセス起動は php artisan serve 上でワーカーが途中終了しやすいため使わない。
     * テストでは `SHOCOTTE_THEME_REFLECT_SYNC=true` でリクエスト内同期実行に切り替える。
     *
     * @param  ThemeReflectTrigger $trigger 起動契機
     */
    public function launch(ThemeReflectTrigger $trigger): void
    {
        if ((bool) config('shocotte.theme.reflect_sync', false)) {
            Artisan::call('shocotte:theme-reflect-run', [
                '--trigger' => $trigger->value,
            ]);

            return;
        }

        $triggerValue = $trigger->value;
        App::terminating(function () use ($triggerValue): void {
            Artisan::call('shocotte:theme-reflect-run', [
                '--trigger' => $triggerValue,
            ]);
        });
    }
}
