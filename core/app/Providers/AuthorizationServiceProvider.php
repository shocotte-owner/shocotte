<?php

declare(strict_types=1);

namespace App\Providers;

use App\Contracts\AuthorizationGate;
use App\Domain\Authorization\Gates\FixedRoleGate;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

/**
 * 既定認可ゲートのバインドと Laravel Gate への接続
 */
class AuthorizationServiceProvider extends ServiceProvider
{
    /**
     * サービス登録
     */
    public function register(): void
    {
        $this->app->singleton(AuthorizationGate::class, FixedRoleGate::class);
    }

    /**
     * プロバイダの起動処理
     *
     * @param AuthorizationGate $authorization 認可ゲート
     */
    public function boot(AuthorizationGate $authorization): void
    {
        // authorize('ability', $slug) / $user->can(...) を AuthorizationGate に接続する
        Gate::define('ability', function (User $user, string $ability) use ($authorization): bool {
            return $authorization->can($user, $ability);
        });
    }
}
