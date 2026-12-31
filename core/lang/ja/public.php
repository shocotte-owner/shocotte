<?php

declare(strict_types=1);

/**
 * 公開 Web / 会員 API の辞書（Public locale 軸）
 *
 * 会員向けバリデーションと公開 UI 固定文言の辞書。
 */
return [
    'locales' => [
        'ja' => '日本語',
        'en' => 'English',
    ],

    'member_password' => [
        'min_chars' => 'パスワードは:min文字以上にしてください。',
        'needs_letter' => 'パスワードに英字を1文字以上含めてください。',
        'needs_number' => 'パスワードに数字を1文字以上含めてください。',
        'needs_symbol' => 'パスワードに記号を1文字以上含めてください。',
    ],
    'validation' => [
        'required' => ':attributeは必須です。',
        'confirmed' => ':attributeの確認が一致しません。',
        'current_password' => '現在のパスワードが正しくありません。',
        'string' => ':attributeは文字列にしてください。',
        'email' => ':attributeは有効なメールアドレスにしてください。',
        'unique' => ':attributeは既に使用されています。',
        'max' => [
            'string' => ':attributeは:max文字以内にしてください。',
        ],
        'min' => [
            'string' => ':attributeは:min文字以上にしてください。',
        ],
        'attributes' => [
            'name' => '名前',
            'email' => 'メールアドレス',
            'current_password' => '現在のパスワード',
            'password' => 'パスワード',
            'password_confirmation' => 'パスワード（確認）',
            'token' => 'トークン',
        ],
    ],

    'errors' => [
        'backend_session_blocks_member' => '管理セッション中は会員機能を利用できません。先にログアウトしてください',
        'member_disabled' => '会員機能は現在ご利用いただけません',
        'member_maintenance' => '会員機能はただいまメンテナンス中です。しばらくしてから再度お試しください。',
        'member_login_disabled' => '会員ログインは現在停止しています',
        'member_registration_disabled' => '会員登録は現在受け付けていません',
        'password_reset_while_logged_in_send' => 'ログイン中はパスワード再設定を利用できません。先にログアウトしてください',
        'password_reset_while_logged_in_complete' => 'ログイン中はパスワード再設定を利用できません',
        'form_not_found' => 'フォームが見つかりません',
        'page_not_found' => 'ページが見つかりません',
        'article_not_found' => '記事が見つかりません',
        'content_not_found' => 'コンテンツが見つかりません',
        'logged_out' => 'ログアウトしました',
        'invalid_credentials' => 'メールアドレスまたはパスワードが正しくありません',
        'too_many_login_attempts' => 'ログインの試行が多すぎます。:seconds 秒後にもう一度お試しください',
        'member_login_unavailable_for_backend' => 'このアカウントは会員ログインを利用できません。管理ログインをご利用ください',
        'member_account_login_stopped' => 'このアカウントはログインを停止されています。管理者にお問い合わせください',
        'email_verification_required' => 'メールアドレスの確認が完了していません。確認メールのリンクを開くか、再送してください',
        'reconsent_not_required' => '現在、再同意の必要はありません。',
        'form_has_no_fields' => 'このフォームは項目が設定されていません。',
        'future_date_not_allowed' => '未来の日付は選択できません。',
        'form_success_default' => '送信しました。ありがとうございます。',
        'consent_required' => '同意してください。',
        'password_reset_link_invalid' => 'リンクが無効か期限切れです。もう一度お試しください',
    ],
];
