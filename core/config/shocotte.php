<?php

declare(strict_types=1);

use App\Domain\Authorization\Services\AdminTwoFactorEnvironment;

return [
    /*
    |--------------------------------------------------------------------------
    | 公開サイト（Next.js）オリジン
    |--------------------------------------------------------------------------
    | 同一オリジン運用（Next が /api をプロキシ）を基本とするが、別オリジン運用時の
    | CORS/Sanctum stateful ドメイン設定にも使う
    */
    'front_url' => env('SHOCOTTE_FRONT_URL', 'http://127.0.0.1:3000'),

    /*
    |--------------------------------------------------------------------------
    | 管理画面 URL の第1セグメント（site_url/{path}/...）
    |--------------------------------------------------------------------------
    | SHOCOTTE_ADMIN_PATH で変更する（既定 admin）。管理 UI からは変えられない
    | 反映は .env 変更後に php artisan config:clear / cache:clear
    | 不正値・予約語（api / storage 等）は admin にフォールバックする
    | API /api/admin/* は対象外
    */
    'admin_path' => (string) env('SHOCOTTE_ADMIN_PATH', 'admin'),

    /*
    |--------------------------------------------------------------------------
    | 管理画面に表示する製品名
    |--------------------------------------------------------------------------
    | ログイン画面のサブタイトルと、管理画面のメニュー上部に表示する。管理 UI からは変えられない
    | 未設定・空のときは Shocotte CMS
    */
    'admin_brand_name' => env('SHOCOTTE_ADMIN_BRAND_NAME'),

    /*
    |--------------------------------------------------------------------------
    | 管理ログインの同時セッション
    |--------------------------------------------------------------------------
    | 同一の管理者・編集者は同時に 1 セッション。管理画面からは変えない
    | invalidate_previous … 新しいログインで以前のセッションを切る（既定）
    | reject_new … ログイン中は新しいログインを受け付けない
    */
    'admin_single_session_policy' => env(
        'SHOCOTTE_ADMIN_SINGLE_SESSION_POLICY',
        'invalidate_previous',
    ),

    /*
    |--------------------------------------------------------------------------
    | 会員ログインの試行回数制限
    |--------------------------------------------------------------------------
    | メールアドレスと IP の組、IP 単独のそれぞれで、秒数内の試行回数の上限
    | 成功した試行も数える。IP はリバースプロキシ配下では SHOCOTTE_TRUSTED_PROXIES の設定が前提
    */
    'member_login' => [
        'attempts_per_identifier' => 5,
        'attempts_per_identifier_decay_seconds' => 60,
        'attempts_per_ip' => 30,
        'attempts_per_ip_decay_seconds' => 60,
    ],

    /*
    |--------------------------------------------------------------------------
    | 管理画面の二段階認証
    |--------------------------------------------------------------------------
    | superuser_disabled … 初期管理者本人だけ追加認証を省略する。通常は false
    | 回数・秒数は検証条件の既定値。サイト全体の ON/OFF と方式は site_settings に登録する
    | HMAC 鍵は APP_KEY。ここには置かない
    */
    'admin_two_factor' => [
        'superuser_disabled' => AdminTwoFactorEnvironment::boolFromRaw(
            env('SHOCOTTE_SUPERUSER_TWO_FACTOR_DISABLED', false),
        ),
        'totp' => [
            'algorithm' => 'sha1',
            'digits' => 6,
            'period_seconds' => 30,
            'window_steps' => 1,
            'enrollment_ttl_seconds' => 600,
        ],
        'email' => [
            'digits' => 6,
            'code_ttl_seconds' => 300,
            'challenge_ttl_seconds' => 600,
            'resend_interval_seconds' => 60,
            'max_sends' => 5,
            'max_failures' => 5,
        ],
        'user_failure_limit' => 10,
        'user_failure_decay_seconds' => 900,
        'recovery_code_count' => 10,
        'superuser_recovery_ttl_seconds' => 1800,
        'proof_ttl_seconds' => 300,
        'password_attempts_per_identifier' => 5,
        'password_attempts_per_identifier_decay_seconds' => 60,
        'password_attempts_per_ip' => 30,
        'password_attempts_per_ip_decay_seconds' => 60,
        'verify_attempts_per_ip' => 60,
        'verify_attempts_per_ip_decay_seconds' => 60,
    ],

    /*
    |--------------------------------------------------------------------------
    | 管理一覧の表示件数（perPage）
    |--------------------------------------------------------------------------
    | SHOCOTTE_ADMIN_LIST_PER_PAGE_ALLOWED … カンマ区切りの許可値（昇順で利用）
    | SHOCOTTE_ADMIN_LIST_PER_PAGE_DEFAULT … 未指定・不正時の既定（allowed に含むこと）
    */
    'admin_list_per_page' => [
        'allowed' => array_values(array_filter(array_map(
            static fn (string $part): int => (int) trim($part),
            explode(',', (string) env('SHOCOTTE_ADMIN_LIST_PER_PAGE_ALLOWED', '10,20,30,50')),
        ), static fn (int $value): bool => $value > 0)),
        'default' => (int) env('SHOCOTTE_ADMIN_LIST_PER_PAGE_DEFAULT', 20),
    ],

    /*
    |--------------------------------------------------------------------------
    | 初期化用管理者（migrate --seed / サイト初期化後のログイン）
    |--------------------------------------------------------------------------
    */
    'init_admin' => [
        'email' => (string) env('SHOCOTTE_INIT_ADMIN_EMAIL', 'admin@example.com'),
        'password' => (string) env('SHOCOTTE_INIT_ADMIN_PASSWORD', 'password'),
        'name' => (string) env('SHOCOTTE_INIT_ADMIN_NAME', '管理者'),
    ],

    /*
    |--------------------------------------------------------------------------
    | サイト初期化（migrate:fresh --seed 相当）
    |--------------------------------------------------------------------------
    | 本番は既定拒否。許可する場合のみ SHOCOTTE_ALLOW_SITE_INITIALIZE_IN_PRODUCTION=true
    */
    'site_initialize' => [
        'allow_in_production' => (bool) env('SHOCOTTE_ALLOW_SITE_INITIALIZE_IN_PRODUCTION', false),
        'backup_directory' => 'site-initialize-backups',
        // 管理画面・API に出す件数（ディスク上の保持件数とは別）
        'backup_list_limit' => 5,
        'backup_retain' => max(1, (int) env('SHOCOTTE_SITE_INITIALIZE_BACKUP_RETAIN', 20)),
    ],

    /*
    |--------------------------------------------------------------------------
    | サイト設定（登録済みキー）
    |--------------------------------------------------------------------------
    | 管理画面から更新可能な key-value。updateOrCreate の対象。public_visible が true の
    | キーだけ GET /api/settings に載る
    */
    'site_settings' => [
        'site_name' => [
            'public_visible' => true,
            'default' => 'Shocotte',
            'type' => 'text',
            'help_key' => 'ui.settings.help.siteName',
        ],
        'site_description' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'textarea',
            'help_key' => 'ui.settings.help.siteDescription',
        ],
        'breadcrumb_enabled' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.breadcrumbEnabled',
        ],
        'site_maintenance_enabled' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.siteMaintenanceEnabled',
        ],
        'site_maintenance_message' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'textarea',
            'help_key' => 'ui.settings.help.siteMaintenanceMessage',
        ],
        'top_sections' => [
            'public_visible' => true,
            'default' => '[]',
            'type' => 'json',
            'help_key' => 'ui.settings.help.topSections',
        ],
        'top_page_display' => [
            'public_visible' => true,
            'default' => 'sections',
            'type' => 'text',
            'options' => ['sections', 'page'],
            'help_key' => 'ui.settings.help.topPageDisplay',
        ],
        'top_page_slug' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'text',
            'help_key' => 'ui.settings.help.topPageSlug',
        ],
        'top_meta_title' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'text',
            'help_key' => 'ui.settings.help.topMetaTitle',
        ],
        'top_meta_description' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'textarea',
            'help_key' => 'ui.settings.help.topMetaDescription',
        ],
        'active_theme' => [
            'public_visible' => true,
            'default' => 'default',
            'type' => 'text',
            'help_key' => 'ui.settings.help.activeTheme',
        ],
        'admin_login_path' => [
            'public_visible' => false,
            'default' => 'login',
            'type' => 'path',
        ],
        'admin_two_factor_enabled' => [
            'public_visible' => false,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.adminTwoFactorEnabled',
        ],
        'admin_two_factor_method' => [
            'public_visible' => false,
            'default' => 'totp',
            'type' => 'text',
            'options' => ['totp', 'email'],
            'help_key' => 'ui.settings.help.adminTwoFactorMethod',
        ],
        'member_enabled' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.memberEnabled',
        ],
        'member_registration_enabled' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
        ],
        'member_login_enabled' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
        ],
        'member_maintenance_enabled' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.memberMaintenanceEnabled',
        ],
        'member_maintenance_message' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'textarea',
            'help_key' => 'ui.settings.help.maintenanceMessage',
        ],
        'member_password_min_length' => [
            'public_visible' => true,
            'default' => '8',
            'type' => 'number',
            'help_key' => 'ui.settings.memberPasswordMinLengthHint',
        ],
        'member_password_require_letter' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
        ],
        'member_password_require_number' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
        ],
        'member_password_require_symbol' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
        ],
        'member_login_history_enabled' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.memberLoginHistoryEnabledHint',
        ],
        'member_login_history_retention_limited' => [
            'public_visible' => false,
            'default' => '1',
            'type' => 'boolean',
            'help_key' => 'ui.settings.memberLoginHistoryRetentionLimitedHint',
        ],
        'member_login_history_max_entries' => [
            'public_visible' => false,
            'default' => '10',
            'type' => 'number',
            'help_key' => 'ui.settings.memberLoginHistoryMaxEntriesHint',
        ],
        'member_login_history_display_max' => [
            'public_visible' => false,
            'default' => '10',
            'type' => 'number',
            'help_key' => 'ui.settings.memberLoginHistoryDisplayMaxHint',
        ],
        'member_registration_legal_enabled' => [
            'public_visible' => true,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.memberRegistrationLegalEnabledHint',
        ],
        'member_registration_privacy_html' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'html',
            'help_key' => 'ui.settings.memberRegistrationPrivacyHtmlHint',
        ],
        'member_registration_terms_html' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'html',
            'help_key' => 'ui.settings.memberRegistrationTermsHtmlHint',
        ],
        'member_registration_legal_mandated_version_id' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_email_verification_enabled' => [
            'public_visible' => true,
            'default' => '1',
            'type' => 'boolean',
        ],
        'nav_items' => [
            'public_visible' => true,
            'default' => '[{"type":"link","label":"ホーム","href":"/"},{"type":"link","label":"記事一覧","href":"/articles"},{"type":"link","label":"このサイトについて","href":"/about"},{"type":"link","label":"お問い合わせ","href":"/contact"}]',
            'type' => 'json',
        ],
        'site_footer_description_html' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'html',
            'help_key' => 'ui.settings.siteFooterDescriptionHtmlHint',
        ],
        'site_footer_copyright_html' => [
            'public_visible' => true,
            'default' => '',
            'type' => 'html',
            'help_key' => 'ui.settings.siteFooterCopyrightHtmlHint',
        ],
        'site_footer_link_columns' => [
            'public_visible' => true,
            'default' => '[]',
            'type' => 'json',
            'help_key' => 'ui.settings.siteFooterLinkColumnsHint',
        ],

        // トランザクションメール（公開 API 非公開。空＝lang/mail.php 既定）
        'mail_accent_color' => [
            'public_visible' => false,
            'default' => '#0f766e',
            'type' => 'color',
        ],
        'transactional_mail_footer_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_password_reset_email_subject' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_password_reset_email_intro_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_password_reset_email_action_label' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_password_reset_email_footer_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'form_confirmation_email_subject' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'form_confirmation_email_intro_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'form_confirmation_email_footer_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_verify_email_subject' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_verify_email_intro_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_verify_email_action_label' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_verify_email_footer_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_withdrawal_email_enabled' => [
            'public_visible' => false,
            'default' => '0',
            'type' => 'boolean',
        ],
        'member_withdrawal_email_subject' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'text',
        ],
        'member_withdrawal_email_intro_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'member_withdrawal_email_footer_html' => [
            'public_visible' => false,
            'default' => '',
            'type' => 'html',
        ],
        'public_primary_locale' => [
            'public_visible' => false,
            'default' => 'ja',
            'type' => 'text',
        ],
        'public_fallback_locale' => [
            'public_visible' => false,
            'default' => 'ja',
            'type' => 'text',
        ],
        'public_i18n_enabled' => [
            'public_visible' => false,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.publicI18nEnabled',
        ],
        'public_locales' => [
            'public_visible' => false,
            'default' => 'ja,en',
            'type' => 'text',
            'help_key' => 'ui.settings.help.publicLocales',
        ],
        'content_mcp_allow_publish' => [
            'public_visible' => false,
            'default' => '0',
            'type' => 'boolean',
            'help_key' => 'ui.settings.help.contentMcpAllowPublish',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | 会員パスワード方針（検証ルール・site_settings キーは enum と連動）
    |--------------------------------------------------------------------------
    | 運用値（最小桁数・トグル）は site_settings の member_password_* から読む。
    | ここはクランプ上限・記号集合などポリシー実装の固定パラメータ
    */
    'member_password_policy' => [
        'min_length_floor' => 6,
        'max_length' => 128,
        'symbol_charset' => '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
    ],

    /*
    |--------------------------------------------------------------------------
    | トランザクションメール（検証上限・製品既定アクセント）
    |--------------------------------------------------------------------------
    | 文面は site_settings に保存（空＝lang/mail.php）。ここはクランプとフォールバック色
    */
    'transactional_mail' => [
        'default_accent' => '#0f766e',
        'html_max_length' => 20000,
        'subject_max_length' => 200,
        'action_label_max_length' => 80,
    ],

    /*
    |--------------------------------------------------------------------------
    | メディア upload（許可 MIME・サイズ上限 KB）
    |--------------------------------------------------------------------------
    | limits が upload 検証時の上限・許可 MIME の根拠。SHOCOTTE_MEDIA_ALLOWED_MIMES で許可 MIME を列挙上書き可。
    | 上限は MIME グループ別 env（KB）で変更可。
    */
    'media' => [
        'allowed_mimes' => array_values(array_filter(array_map(
            static fn (string $part): string => trim($part),
            explode(',', (string) env('SHOCOTTE_MEDIA_ALLOWED_MIMES', '')),
        ))),
        'limits' => [
            'image/jpeg' => (int) env('SHOCOTTE_MEDIA_MAX_KB_IMAGE', 10240),
            'image/png' => (int) env('SHOCOTTE_MEDIA_MAX_KB_IMAGE', 10240),
            'image/gif' => (int) env('SHOCOTTE_MEDIA_MAX_KB_IMAGE', 10240),
            'image/webp' => (int) env('SHOCOTTE_MEDIA_MAX_KB_IMAGE', 10240),
            'video/mp4' => (int) env('SHOCOTTE_MEDIA_MAX_KB_VIDEO', 512000),
            'video/webm' => (int) env('SHOCOTTE_MEDIA_MAX_KB_VIDEO', 512000),
            'application/pdf' => (int) env('SHOCOTTE_MEDIA_MAX_KB_PDF', 20480),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | 公開テーマ反映ビルド（Next.js）
    |--------------------------------------------------------------------------
    | SHOCOTTE_WEB_PATH … web ディレクトリ（未設定時は core の兄弟 ../web を試す）
    | SHOCOTTE_THEME_BUILD_COMMAND … 既定 npm run build（prebuild で registry 生成・検証）
    | SHOCOTTE_THEME_RESTART_COMMAND … 任意。未設定ならビルド後は手動再起動を案内
    | SHOCOTTE_THEME_IMPORT_COMMAND … 部品 HTML 取り込み CLI（{slug} {input} {name} {description}）
    */
    'theme' => [
        'web_path' => (string) env('SHOCOTTE_WEB_PATH', ''),
        'build_command' => (string) env('SHOCOTTE_THEME_BUILD_COMMAND', 'npm run build'),
        'restart_command' => (string) env('SHOCOTTE_THEME_RESTART_COMMAND', ''),
        'build_timeout_seconds' => (int) env('SHOCOTTE_THEME_BUILD_TIMEOUT', 900),
        'restart_timeout_seconds' => (int) env('SHOCOTTE_THEME_RESTART_TIMEOUT', 120),
        'import_command' => (string) env(
            'SHOCOTTE_THEME_IMPORT_COMMAND',
            'npx tsx scripts/import-theme-from-html.ts --slug {slug} --input {input}{name}{description}',
        ),
        'import_registry_command' => (string) env(
            'SHOCOTTE_THEME_IMPORT_REGISTRY_COMMAND',
            'npx tsx scripts/generate-theme-registry.ts',
        ),
        'import_timeout_seconds' => (int) env('SHOCOTTE_THEME_IMPORT_TIMEOUT', 300),
        'reflect_sync' => (bool) env('SHOCOTTE_THEME_REFLECT_SYNC', false),
    ],

    /*
    |--------------------------------------------------------------------------
    | オプションモジュール zip
    |--------------------------------------------------------------------------
    | archive_directory … storage/app 配下の zip 保管ルート（相対）
    | zip_dir … デモ用署名済み zip のディレクトリ。空なら運営者のアップロード以外で install しない
    | bundled_archives … 基本 CMS 内包 zip（storage 相対。未配置時は modules/bundled/{key}.zip を試す）
    | core_version … module.json の minCoreVersion 照合用
    | max_upload_kilobytes … アップロード上限（KB）
    | signing_public_key … APP_ENV=testing のときだけ使う公開鍵。運用時は ModuleSignature::PUBLIC_KEY
    */
    'modules' => [
        'archive_directory' => 'modules',
        'zip_dir' => rtrim((string) env('SHOCOTTE_MODULE_ZIP_DIR', ''), '/'),
        'signing_public_key' => env('SHOCOTTE_MODULE_SIGNING_PUBLIC_KEY'),
        'bundled_archives' => [
        ],
        'core_version' => '2.0.0',
        'max_upload_kilobytes' => max(1, (int) env('SHOCOTTE_MODULE_MAX_UPLOAD_KB', 51200)),
    ],
];
