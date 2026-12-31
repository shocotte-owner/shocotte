<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Actions;

use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Domain\ThemeBuild\Services\ThemeReflectRequestService;
use App\Domain\ThemeRegistry\Dto\RegisteredThemeDeletionResult;
use App\Domain\ThemeRegistry\Services\ThemeRegistryDeletionService;

/** 登録済みテーマ削除 */
final readonly class DeleteRegisteredThemeAction
{
    /**
     * @param ThemeRegistryDeletionService $deletion       テーマ削除
     * @param ThemeReflectRequestService   $reflectRequest 反映起動
     */
    public function __construct(
        private ThemeRegistryDeletionService $deletion,
        private ThemeReflectRequestService $reflectRequest,
    ) {}

    /**
     * @param string $slug テーマ識別子
     */
    public function execute(string $slug): RegisteredThemeDeletionResult
    {
        $result = $this->deletion->delete(trim($slug));
        $reflectRequested = $this->tryRequestReflect();

        return new RegisteredThemeDeletionResult(
            activeThemeReset: $result->activeThemeReset,
            reflectRequested: $reflectRequested,
        );
    }

    /**
     * 削除後の公開反映を試みる
     */
    private function tryRequestReflect(): bool
    {
        try {
            $this->reflectRequest->request(ThemeReflectTrigger::Delete);

            return true;
        } catch (ThemeReflectAlreadyRunning) {
            return false;
        }
    }
}
