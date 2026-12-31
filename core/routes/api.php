<?php

declare(strict_types=1);

use App\Domain\Authorization\Enums\AdminSecurityOperation;
use App\Enums\Ability;
use App\Http\Controllers\Admin\ActivityController;
use App\Http\Controllers\Admin\AdminI18nController;
use App\Http\Controllers\Admin\AdminSecurityController;
use App\Http\Controllers\Admin\AdminSettingsTwoFactorController;
use App\Http\Controllers\Admin\AdminTwoFactorResetController;
use App\Http\Controllers\Admin\ArticleController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FormSubmissionController;
use App\Http\Controllers\Admin\MailPreviewController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\ModuleController;
use App\Http\Controllers\Admin\NotFoundPageController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\RegisteredThemeController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\SiteInitializeController;
use App\Http\Controllers\Admin\TaxonomyController;
use App\Http\Controllers\Admin\ThemeBuildController;
use App\Http\Controllers\Admin\ThemeImportController;
use App\Http\Controllers\Admin\ThemeReflectController;
use App\Http\Controllers\Admin\TopSettingController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Api\AdminBasePathController;
use App\Http\Controllers\Api\AdminLoginChallengeResendController;
use App\Http\Controllers\Api\AdminLoginController;
use App\Http\Controllers\Api\AdminLoginEnrollmentController;
use App\Http\Controllers\Api\AdminLoginPathController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MemberEmailVerificationController;
use App\Http\Controllers\Api\MemberEmailVerificationResendController;
use App\Http\Controllers\Api\MemberLoginController;
use App\Http\Controllers\Api\MemberLoginHistoryController;
use App\Http\Controllers\Api\MemberPasswordController;
use App\Http\Controllers\Api\MemberPasswordResetController;
use App\Http\Controllers\Api\MemberProfileController;
use App\Http\Controllers\Api\MemberRegisterController;
use App\Http\Controllers\Api\MemberRegistrationLegalConsentController;
use App\Http\Controllers\Api\MemberWithdrawController;
use App\Http\Controllers\Api\PublicArticleController;
use App\Http\Controllers\Api\PublicFormController;
use App\Http\Controllers\Api\PublicI18nController;
use App\Http\Controllers\Api\PublicModulesController;
use App\Http\Controllers\Api\PublicNotFoundPageController;
use App\Http\Controllers\Api\PublicPageController;
use App\Http\Controllers\Api\PublicProductVersionController;
use App\Http\Controllers\Api\PublicResolveController;
use App\Http\Controllers\Api\PublicSettingController;
use App\Http\Controllers\Api\PublicSitemapController;
use App\Http\Controllers\Api\PublicTopController;
use App\Http\Controllers\OAuth\AuthorizationConsentController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| 認証（Sanctum stateful / Cookie）
|--------------------------------------------------------------------------
| 管理者ログインと会員ログインは別系統。相互排他（バックエンド可否）で受け付けを分ける
| セッション状態の取得（/auth/me）とログアウト（/auth/logout）は両者共通
*/
Route::post('/admin/login', [AdminLoginController::class, 'store']);
Route::get('/admin/login/challenge', [AdminLoginController::class, 'show']);
Route::post('/admin/login/challenge/cancel', [AdminLoginController::class, 'destroy']);
Route::post('/admin/login/challenge/verify', [AdminLoginController::class, 'verify']);
Route::post('/admin/login/recovery', [AdminLoginController::class, 'recover'])->middleware('throttle:60,1');
Route::post('/admin/login/challenge/resend', [AdminLoginChallengeResendController::class, 'store']);
Route::post('/admin/login/enrollment/start', [AdminLoginEnrollmentController::class, 'store']);
Route::post('/admin/login/enrollment/confirm', [AdminLoginEnrollmentController::class, 'confirm']);
Route::post('/admin/login/enrollment/acknowledge', [AdminLoginEnrollmentController::class, 'acknowledge']);
Route::get('/admin/base-path', [AdminBasePathController::class, 'show']);
Route::get('/admin/login-path', [AdminLoginPathController::class, 'show']);
Route::get('/admin/i18n', [AdminI18nController::class, 'show']);
Route::post('/member/login', [MemberLoginController::class, 'store'])
    ->middleware(['member.site', 'member.login']);
Route::post('/member/register', [MemberRegisterController::class, 'store'])
    ->middleware(['member.site', 'member.registration']);
Route::post('/member/password-reset', [MemberPasswordResetController::class, 'send'])
    ->middleware(['member.site', 'member.login', 'member.password-reset-guest:send']);
Route::post('/member/password-reset/complete', [MemberPasswordResetController::class, 'complete'])
    ->middleware(['member.site', 'member.login', 'member.password-reset-guest:complete']);
Route::post('/member/email/verification-notification', [MemberEmailVerificationResendController::class, 'store'])
    ->middleware(['member.site', 'member.registration', 'throttle:6,1']);
Route::get('/member/email/verify/{id}/{hash}', [MemberEmailVerificationController::class, 'verify'])
    ->middleware(['signed:relative', 'throttle:6,1'])
    ->name('member.verification.verify');
Route::middleware(['auth:sanctum', 'member.site'])->prefix('member')->group(function (): void {
    Route::get('profile', [MemberProfileController::class, 'show'])->middleware('member.session');
    Route::put('profile', [MemberProfileController::class, 'update'])->middleware('member.session');
    Route::put('password', [MemberPasswordController::class, 'update'])->middleware('member.session');
    Route::get('login-history', [MemberLoginHistoryController::class, 'index'])
        ->middleware('member.session');
    Route::post('registration-legal-consent', [MemberRegistrationLegalConsentController::class, 'store'])
        ->middleware('member.session');
    Route::post('withdraw', [MemberWithdrawController::class, 'store'])->middleware('member.session');
});
Route::get('/auth/me', [AuthController::class, 'me'])
    ->middleware('admin.session-key');
Route::post('/auth/logout', [AuthController::class, 'logout'])
    ->middleware(['auth:sanctum', 'admin.session-key']);

/*
|--------------------------------------------------------------------------
| OAuth 同意用 API（Next 同意画面。authorization_endpoint 自体は Front）
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'admin.cookie', 'admin.session-key', 'backend'])
    ->prefix('oauth')
    ->group(function (): void {
        Route::get('authorization', [AuthorizationConsentController::class, 'show'])
            ->middleware('throttle:60,1');
        Route::post('authorization/approve', [AuthorizationConsentController::class, 'approve'])
            ->middleware('throttle:30,1');
        Route::post('authorization/deny', [AuthorizationConsentController::class, 'deny'])
            ->middleware('throttle:30,1');
    });

/*
|--------------------------------------------------------------------------
| 公開 API（Next の SSR が読む。Cookie があれば会員判定）
|--------------------------------------------------------------------------
*/
Route::get('/settings', [PublicSettingController::class, 'index']);
Route::get('/public/i18n', [PublicI18nController::class, 'show']);
Route::get('/public/modules', [PublicModulesController::class, 'index']);
Route::get('/public/product-version', [PublicProductVersionController::class, 'show']);
Route::get('/public/resolve/{slug}', [PublicResolveController::class, 'show']);
Route::get('/public/not-found-page', [PublicNotFoundPageController::class, 'show']);
Route::get('/public/top', [PublicTopController::class, 'show']);
Route::get('/public/sitemap', [PublicSitemapController::class, 'index']);
Route::get('/articles', [PublicArticleController::class, 'index']);
Route::get('/articles/{slug}', [PublicArticleController::class, 'show']);
/** @deprecated resolve API へ移行。loader 一本化後に削除予定 */
Route::get('/pages/{slug}', [PublicPageController::class, 'show']);
/** @deprecated resolve API へ移行。loader 一本化後に削除予定 */
Route::get('/forms/{slug}', [PublicFormController::class, 'show']);
Route::post('/forms/{slug}', [PublicFormController::class, 'submit']);

/*
|--------------------------------------------------------------------------
| 管理 API（認証必須。各グループを ability で保護）
|--------------------------------------------------------------------------
| 認可の判断は AuthorizationGate 実装に委ねる（standard=FixedRoleGate）
*/
Route::middleware(['auth:sanctum,mcp_content_oauth', 'admin.session-key', 'backend'])->prefix('admin')->group(function (): void {
    // ダッシュボード・プロフィールはバックエンド利用者なら誰でも（ability 単位の制限なし）
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::put('/i18n/locale', [AdminI18nController::class, 'updateLocale']);

    // 本人用セキュリティはユーザー管理や設定管理の権限を要求しない
    Route::middleware('admin.cookie')->group(function (): void {
        Route::get('security', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::State->value);
        Route::post('security/reauthenticate', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::Reauthenticate->value);
        Route::post('security/enrollment/start', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::EnrollmentStart->value);
        Route::post('security/enrollment/confirm', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::EnrollmentConfirm->value);
        Route::post('security/enrollment/acknowledge', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::EnrollmentAcknowledge->value);
        Route::post('security/email/send', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::EmailSend->value);
        Route::post('security/email/confirm', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::EmailConfirm->value);
        Route::post('security/recovery-codes/regenerate', AdminSecurityController::class)->defaults('operation', AdminSecurityOperation::Regenerate->value);
    });

    // 記事（記事周辺 … 編集者も可）
    Route::middleware('ability:'.Ability::ArticlesManage->value)->group(function (): void {
        Route::get('articles/order', [ArticleController::class, 'order']);
        Route::get('articles/order/items', [ArticleController::class, 'orderItems']);
        Route::put('articles/order', [ArticleController::class, 'reorder']);
        Route::patch('articles/{article}/status', [ArticleController::class, 'updateStatus']);
        Route::apiResource('articles', ArticleController::class);
    });

    // 固定ページ
    Route::middleware('ability:'.Ability::PagesManage->value)->group(function (): void {
        Route::apiResource('pages', PageController::class);
    });

    // TOP ページ設定（編集者も可。サイト設定一式とは分離）
    Route::middleware('ability:'.Ability::TopManage->value)->group(function (): void {
        Route::get('top-settings', [TopSettingController::class, 'index']);
        Route::put('top-settings', [TopSettingController::class, 'update']);
    });

    // メディア
    Route::middleware('ability:'.Ability::MediaManage->value)->group(function (): void {
        Route::get('media/upload-policy', [MediaController::class, 'uploadPolicy']);
        Route::get('media', [MediaController::class, 'index']);
        Route::post('media', [MediaController::class, 'store']);
        Route::delete('media/{media}', [MediaController::class, 'destroy']);
    });

    // カテゴリ・タグ
    Route::middleware('ability:'.Ability::TaxonomyManage->value)->group(function (): void {
        Route::get('taxonomy', [TaxonomyController::class, 'index']);
        Route::post('taxonomy/categories', [TaxonomyController::class, 'storeCategory']);
        Route::put('taxonomy/categories/{category}', [TaxonomyController::class, 'updateCategory']);
        Route::delete('taxonomy/categories/{category}', [TaxonomyController::class, 'destroyCategory']);
        Route::post('taxonomy/tags', [TaxonomyController::class, 'storeTag']);
        Route::put('taxonomy/tags/{tag}', [TaxonomyController::class, 'updateTag']);
        Route::delete('taxonomy/tags/{tag}', [TaxonomyController::class, 'destroyTag']);
    });

    // ユーザー（一覧・参照は users.manage。作成・更新・削除はサブ）
    Route::middleware('ability:'.Ability::UsersManage->value)->group(function (): void {
        Route::get('users/backend', [UserController::class, 'indexBackend']);
        Route::get('users/customers', [UserController::class, 'indexCustomers']);
        Route::get('users/assignable-roles', [UserController::class, 'assignableRoles']);
        Route::get('users/{user}/login-history', [UserController::class, 'loginHistory'])
            ->withTrashed();
        Route::patch('users/{user}/email-verification', [UserController::class, 'verifyMemberEmail']);
        Route::get('users/{user}', [UserController::class, 'show']);
        Route::get('users/{user}/two-factor', [AdminTwoFactorResetController::class, 'show'])->middleware('admin.cookie');
    });
    Route::middleware('ability:'.Ability::UsersCreate->value)->group(function (): void {
        Route::post('users', [UserController::class, 'store']);
    });
    Route::middleware('ability:'.Ability::UsersUpdate->value)->group(function (): void {
        Route::post('users/{user}/two-factor/reset', [AdminTwoFactorResetController::class, 'store'])->middleware('admin.cookie');
        Route::post('users/{user}/two-factor/reset/notify', [AdminTwoFactorResetController::class, 'notify'])->middleware(['admin.cookie', 'throttle:5,1']);
        Route::put('users/{user}', [UserController::class, 'update']);
        Route::patch('users/{user}', [UserController::class, 'update']);
    });
    Route::middleware('ability:'.Ability::UsersDelete->value)->group(function (): void {
        Route::delete('users/{user}', [UserController::class, 'destroy']);
    });

    // 設定（管理者のみ）
    Route::middleware('ability:'.Ability::SettingsManage->value)->group(function (): void {
        Route::middleware('admin.cookie')->group(function (): void {
            Route::post('settings/two-factor/reauthenticate', [AdminSettingsTwoFactorController::class, 'reauthenticate']);
            Route::post('settings/two-factor/destination', [AdminSettingsTwoFactorController::class, 'start']);
            Route::post('settings/two-factor/destination/confirm', [AdminSettingsTwoFactorController::class, 'confirm']);
            Route::post('settings/two-factor/destination/acknowledge', [AdminSettingsTwoFactorController::class, 'acknowledge']);
        });
        Route::get('settings', [SettingController::class, 'index']);
        Route::put('settings', [SettingController::class, 'update']);
        Route::get('settings/not-found-page', [NotFoundPageController::class, 'show']);
        Route::put('settings/not-found-page', [NotFoundPageController::class, 'update']);
        Route::delete('settings/not-found-page', [NotFoundPageController::class, 'destroy']);
        Route::get('settings/initialize/backups', [SiteInitializeController::class, 'backups']);
        Route::get('settings/initialize/backups/{filename}', [SiteInitializeController::class, 'download'])
            ->where('filename', 'shocotte-db-\d{4}-\d{2}-\d{2}_\d{6}\.zip');
        Route::post('settings/initialize', [SiteInitializeController::class, 'store']);
        Route::get('settings/registered-themes', [RegisteredThemeController::class, 'index']);
        Route::get('settings/registered-themes/{slug}/preview-top', [RegisteredThemeController::class, 'previewTop'])
            ->where('slug', '[a-z][a-z0-9-]*');
        Route::delete('settings/registered-themes/{slug}', [RegisteredThemeController::class, 'destroy'])
            ->where('slug', '[a-z][a-z0-9-]*');
        Route::get('settings/theme-reflect', [ThemeReflectController::class, 'show']);
        Route::post('settings/theme-build', [ThemeBuildController::class, 'store']);
        Route::post('settings/theme-import', [ThemeImportController::class, 'store']);
        Route::post('settings/mail/preview/password-reset', [MailPreviewController::class, 'passwordReset']);
        Route::post('settings/mail/preview/form-confirmation', [MailPreviewController::class, 'formConfirmation']);
        Route::post('settings/mail/preview/email-verification', [MailPreviewController::class, 'emailVerification']);
        Route::post('settings/mail/preview/withdrawal', [MailPreviewController::class, 'withdrawal']);
        Route::get('modules', [ModuleController::class, 'index']);
        Route::post('modules/upload', [ModuleController::class, 'upload']);
        Route::post('modules/{key}/install', [ModuleController::class, 'install'])
            ->where('key', '[a-z][a-z0-9-]*');
        Route::post('modules/{key}/enable', [ModuleController::class, 'enable'])
            ->where('key', '[a-z][a-z0-9-]*');
        Route::post('modules/{key}/disable', [ModuleController::class, 'disable'])
            ->where('key', '[a-z][a-z0-9-]*');
        Route::post('modules/{key}/uninstall', [ModuleController::class, 'uninstall'])
            ->where('key', '[a-z][a-z0-9-]*');
    });

    // フォーム受信（管理者のみ）
    Route::middleware('ability:'.Ability::InboxView->value)->group(function (): void {
        Route::get('form-submissions/form-slugs', [FormSubmissionController::class, 'formSlugs']);
        Route::get('form-submissions', [FormSubmissionController::class, 'index']);
        Route::get('form-submissions/{formSubmission}', [FormSubmissionController::class, 'show']);
    });

    // 操作履歴（管理者のみ）
    Route::middleware('ability:'.Ability::AuditView->value)->group(function (): void {
        Route::get('activity/causers', [ActivityController::class, 'causers']);
        Route::get('activity', [ActivityController::class, 'index']);
    });
});
