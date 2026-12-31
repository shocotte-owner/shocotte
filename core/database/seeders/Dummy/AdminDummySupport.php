<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Models\ActivityLog;
use App\Models\Article;
use App\Models\FormSubmission;
use App\Models\Media;
use App\Models\Page;
use App\Models\User;
use App\Support\ModuleRegistry;

/**
 * 管理画面一覧の大量データ確認用 dummy の共通定数・削除ヘルパ
 *
 * 通常シーダ（DefaultUsers / DemoContent）のデータには触れない。
 * 有効なモジュールが登録したターゲットも合わせて解決する。
 */
final class AdminDummySupport
{
    public const string SLUG_PREFIX = 'dummy-admin-';

    public const string ACTION_PREFIX = 'dummy.admin.';

    public const string EMAIL_PREFIX = 'dummy.admin.';

    public const string EMAIL_DOMAIN = 'shocotte.invalid';

    public const string FORM_SLUG = 'dummy-admin-inbox';

    /** 旧プレフィックス（リネーム前の dummy 削除用） */
    private const string LEGACY_SLUG_PREFIX = 'dummy-ui-';

    private const string LEGACY_ACTION_PREFIX = 'dummy.pagination.';

    private const string LEGACY_EMAIL_PREFIX = 'dummy.pagination.';

    private const string LEGACY_FORM_SLUG = 'dummy-ui-inbox';

    /** /admin/articles — 既定 perPage（20）を 1 件超える件数 */
    public const int ARTICLE_COUNT = 21;

    /** /admin/pages */
    public const int PAGE_COUNT = 25;

    /** /admin/media（一覧・ピッカー。ピッカーは許可最大件数のためそれ超） */
    public const int MEDIA_COUNT = 75;

    /** /admin/activity */
    public const int ACTIVITY_COUNT = 55;

    /** /admin/form-submissions */
    public const int FORM_SUBMISSION_COUNT = 35;

    /** /admin/users · backend（既存 admin/editor 除く） */
    public const int BACKEND_USER_COUNT = 22;

    /** /admin/users · customers（既存 customer 除く） */
    public const int CUSTOMER_COUNT = 25;

    /** 記事 dummy を削除 */
    public static function purgeArticles(): void
    {
        Article::query()
            ->where(fn ($q) => $q
                ->where('slug', 'like', self::SLUG_PREFIX.'article-%')
                ->orWhere('slug', 'like', self::LEGACY_SLUG_PREFIX.'article-%'))
            ->delete();
    }

    /** 固定ページ dummy を削除 */
    public static function purgePages(): void
    {
        Page::query()
            ->where(fn ($q) => $q
                ->where('slug', 'like', self::SLUG_PREFIX.'page-%')
                ->orWhere('slug', 'like', self::LEGACY_SLUG_PREFIX.'page-%'))
            ->delete();
    }

    /** メディア dummy を削除 */
    public static function purgeMedia(): void
    {
        Media::query()
            ->where(fn ($q) => $q
                ->where('path', 'like', self::SLUG_PREFIX.'%')
                ->orWhere('path', 'like', self::LEGACY_SLUG_PREFIX.'%'))
            ->delete();
    }

    /** 操作履歴 dummy を削除 */
    public static function purgeActivityLogs(): void
    {
        ActivityLog::query()
            ->where(fn ($q) => $q
                ->where('action', 'like', self::ACTION_PREFIX.'%')
                ->orWhere('action', 'like', self::LEGACY_ACTION_PREFIX.'%'))
            ->delete();
    }

    /** フォーム送信 dummy を削除 */
    public static function purgeFormSubmissions(): void
    {
        FormSubmission::query()
            ->whereIn('form_slug', [self::FORM_SLUG, self::LEGACY_FORM_SLUG])
            ->delete();
    }

    /** dummy ユーザー（editor + customer）を削除 */
    public static function purgeUsers(): void
    {
        User::withTrashed()
            ->where(fn ($q) => $q
                ->where('email', 'like', self::EMAIL_PREFIX.'%@'.self::EMAIL_DOMAIN)
                ->orWhere('email', 'like', self::LEGACY_EMAIL_PREFIX.'%@'.self::EMAIL_DOMAIN))
            ->forceDelete();
    }

    /** 管理ユーザー（editor）dummy のみ削除 */
    public static function purgeBackendUsers(): void
    {
        User::withTrashed()
            ->where(fn ($q) => $q
                ->where('email', 'like', self::EMAIL_PREFIX.'editor.%@'.self::EMAIL_DOMAIN)
                ->orWhere('email', 'like', self::LEGACY_EMAIL_PREFIX.'editor.%@'.self::EMAIL_DOMAIN))
            ->forceDelete();
    }

    /** 会員（customer）dummy のみ削除 */
    public static function purgeCustomers(): void
    {
        User::withTrashed()
            ->where(fn ($q) => $q
                ->where('email', 'like', self::EMAIL_PREFIX.'customer.%@'.self::EMAIL_DOMAIN)
                ->orWhere('email', 'like', self::LEGACY_EMAIL_PREFIX.'customer.%@'.self::EMAIL_DOMAIN))
            ->forceDelete();
    }

    /**
     * 本体のターゲット名（有効なモジュールのターゲットは {@see ModuleRegistry} から加わる）
     *
     * @var list<string>
     */
    public const array TARGETS = [
        'articles',
        'pages',
        'media',
        'activity',
        'forms',
        'backend-users',
        'customers',
    ];

    /**
     * 複数ターゲットをまとめた投入／削除（all には含めない。重複投入を避ける）
     *
     * @var array<string, list<string>>
     */
    public const array COMPOSITE_TARGETS = [
        'list-paging' => ['articles'],
    ];

    /** @var array<string, class-string> */
    private const array SEEDERS = [
        'articles' => AdminDummyArticlesSeeder::class,
        'pages' => AdminDummyPagesSeeder::class,
        'media' => AdminDummyMediaSeeder::class,
        'activity' => AdminDummyActivitySeeder::class,
        'forms' => AdminDummyFormSubmissionsSeeder::class,
        'backend-users' => AdminDummyBackendUsersSeeder::class,
        'customers' => AdminDummyCustomersSeeder::class,
    ];

    /** @var array<string, class-string> */
    private const array PURGERS = [
        'articles' => AdminDummyArticlesPurgeSeeder::class,
        'pages' => AdminDummyPagesPurgeSeeder::class,
        'media' => AdminDummyMediaPurgeSeeder::class,
        'activity' => AdminDummyActivityPurgeSeeder::class,
        'forms' => AdminDummyFormSubmissionsPurgeSeeder::class,
        'backend-users' => AdminDummyBackendUsersPurgeSeeder::class,
        'customers' => AdminDummyCustomersPurgeSeeder::class,
    ];

    /**
     * 投入対象の Seeder クラス一覧を返す
     *
     * @param string $target All / {@see self::validTargetNames()} のいずれか
     * @return list<class-string>
     */
    public static function seedClasses(string $target = 'all'): array
    {
        return self::resolveClasses($target, self::classMap('seed'));
    }

    /**
     * 削除対象の Seeder クラス一覧を返す
     *
     * @param string $target All / {@see self::validTargetNames()} のいずれか
     * @return list<class-string>
     */
    public static function purgeClasses(string $target = 'all'): array
    {
        return self::resolveClasses($target, self::classMap('purge'));
    }

    /**
     * 指定可能なターゲット名（ヘルプ・例外メッセージ用）
     *
     * @return list<string>
     */
    public static function validTargetNames(): array
    {
        return array_merge(
            ['all'],
            array_keys(self::classMap('seed')),
            array_keys(self::COMPOSITE_TARGETS),
        );
    }

    /**
     * 本体とモジュールのターゲット名 → Seeder クラス
     *
     * @param  'seed'|'purge' $kind 投入か削除か
     * @return array<string, class-string>
     */
    private static function classMap(string $kind): array
    {
        $map = match ($kind) {
            'seed' => self::SEEDERS,
            'purge' => self::PURGERS,
        };

        foreach (app(ModuleRegistry::class)->adminDummyTargets() as $target => $classes) {
            $map[$target] ??= $classes[$kind];
        }

        return $map;
    }

    /**
     * @param string                      $target All / {@see self::validTargetNames()} のいずれか
     * @param array<string, class-string> $map
     * @return list<class-string>
     */
    private static function resolveClasses(string $target, array $map): array
    {
        if ($target === 'all') {
            return array_values($map);
        }

        if (isset(self::COMPOSITE_TARGETS[$target])) {
            $keys = array_merge(
                self::COMPOSITE_TARGETS[$target],
                app(ModuleRegistry::class)->adminDummyCompositeMembers($target),
            );
            $classes = [];
            foreach ($keys as $key) {
                if (isset($map[$key])) {
                    $classes[] = $map[$key];
                }
            }

            return $classes;
        }

        if (! isset($map[$target])) {
            throw new \InvalidArgumentException(
                'Invalid admin dummy target "'.$target.'". Valid: '.implode(', ', self::validTargetNames())
            );
        }

        return [$map[$target]];
    }

    /**
     * CLI / make から渡されたターゲット（未指定時は all）
     */
    public static function targetFromEnvironment(): string
    {
        $value = getenv('ADMIN_DUMMY_TARGET');

        return $value !== false && $value !== '' ? (string) $value : 'all';
    }

    /**
     * 連番をゼロ埋め文字列にする
     *
     * @param integer $value  連番
     * @param integer $length 桁数
     */
    public static function pad(int $value, int $length = 2): string
    {
        return str_pad((string) $value, $length, '0', STR_PAD_LEFT);
    }

    /** デモ管理者 ID（記事著者・メディア upload 用） */
    public static function adminUserId(): ?int
    {
        return User::query()->where('email', 'admin@example.com')->value('id');
    }
}
