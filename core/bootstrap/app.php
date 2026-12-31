<?php

declare(strict_types=1);

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Http\Controllers\OAuth\AuthorizationServerMetadataController;
use App\Http\Controllers\OAuth\ConsumeMcpHttpRateController;
use App\Http\Controllers\OAuth\RecordMcpHttpAuditController;
use App\Http\Controllers\OAuth\RevokeTokenController;
use App\Http\Controllers\OAuth\ValidateResourceAccessTokenController;
use App\Http\Controllers\PublicStorageController;
use App\Http\Middleware\EnsureAbility;
use App\Http\Middleware\EnsureAdminCookieAuth;
use App\Http\Middleware\EnsureAdminSessionKey;
use App\Http\Middleware\EnsureBackendAccess;
use App\Http\Middleware\EnsureMemberLoginAccess;
use App\Http\Middleware\EnsureMemberPasswordResetGuest;
use App\Http\Middleware\EnsureMemberRegistrationAccess;
use App\Http\Middleware\EnsureMemberSessionAccess;
use App\Http\Middleware\EnsureMemberSiteAccess;
use App\Http\Middleware\EnsureShocotteFrontendRequestsAreStateful;
use App\Http\Middleware\RejectNonSqliteE2eClient;
use App\Http\Middleware\SetAdminLocale;
use App\Http\Middleware\SetPublicLocale;
use App\Support\AdminLocale;
use App\Support\ApiCase;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use Laravel\Passport\Http\Controllers\AccessTokenController;

$defaultStoragePath = dirname(__DIR__).'/storage';
$configuredStoragePath = getenv('APP_STORAGE_PATH');
$storagePath = is_string($configuredStoragePath) && $configuredStoragePath !== ''
    ? $configuredStoragePath
    : $defaultStoragePath;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function (): void {
            Route::post('/oauth/token', [AccessTokenController::class, 'issueToken'])
                ->middleware('throttle:30,1')
                ->name('passport.token');
            Route::post('/oauth/revoke', [RevokeTokenController::class, 'revoke'])
                ->middleware('throttle:30,1')
                ->name('passport.revoke');
            Route::post('/oauth/resource-token/validate', ValidateResourceAccessTokenController::class)
                ->middleware('throttle:mcp-oauth-resource-token-validate')
                ->name('mcp.oauth.resource-token.validate');
            Route::post('/oauth/mcp-rate/consume', ConsumeMcpHttpRateController::class)
                ->name('mcp.oauth.mcp-rate.consume');
            Route::post('/oauth/mcp-audit', RecordMcpHttpAuditController::class)
                ->name('mcp.oauth.mcp-audit');
            Route::get(
                '/.well-known/oauth-authorization-server',
                [AuthorizationServerMetadataController::class, 'show'],
            );
            Route::get('/storage/{path}', [PublicStorageController::class, 'show'])
                ->where('path', '.*')
                ->middleware(EnsureShocotteFrontendRequestsAreStateful::class);
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // SPA(Next.js)からの同一オリジン Cookie 認証を成立させる（Sanctum stateful）
        $middleware->encryptCookies(except: [
            PublicLocaleCookie::Visitor->value,
        ]);
        $middleware->api(prepend: [
            RejectNonSqliteE2eClient::class,
            EnsureShocotteFrontendRequestsAreStateful::class,
            SetAdminLocale::class,
            SetPublicLocale::class,
        ]);

        // backend=バックエンド可否の前段ガード、ability=ability 単位の認可ゲート
        // （standard は FixedRoleGate が解決する）
        $middleware->alias([
            'backend' => EnsureBackendAccess::class,
            'ability' => EnsureAbility::class,
            'admin.session-key' => EnsureAdminSessionKey::class,
            'admin.cookie' => EnsureAdminCookieAuth::class,
            'member.login' => EnsureMemberLoginAccess::class,
            'member.password-reset-guest' => EnsureMemberPasswordResetGuest::class,
            'member.registration' => EnsureMemberRegistrationAccess::class,
            'member.session' => EnsureMemberSessionAccess::class,
            'member.site' => EnsureMemberSiteAccess::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'errors' => ApiCase::toCamelKeys($e->errors()),
                ], $e->status);
            }

            return null;
        });
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->expectsJson() && AdminLocale::isAdminApiPath($request)) {
                return response()->json([
                    'message' => __('admin.errors.unauthenticated'),
                ], 401);
            }

            return null;
        });
    })->create()
    ->useStoragePath($storagePath);
