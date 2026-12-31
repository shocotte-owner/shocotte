<?php

declare(strict_types=1);

return [

    'shared' => [
        'footer_html' => '<p>本メールはシステムから自動送信されています。</p>',
    ],

    'password_reset' => [
        'subject' => '【{{site_name}}】パスワード再設定のご案内',
        'intro_html' => '<p>{{email}} 様</p><p>パスワード再設定のリクエストを受け付けました。下のボタンから新しいパスワードを設定してください。</p><p>心当たりがない場合は、このメールを破棄してください。</p>',
        'action_label' => 'パスワードを再設定する',
        'action_url_hint' => 'ボタンがうまく動かない場合は、次の URL をブラウザに貼り付けてください。',
        'footer_html' => '<p>リンクの有効期限を過ぎた場合は、再度パスワード再設定をお申し込みください。</p>',
    ],

    'form_confirmation' => [
        'subject' => '【{{site_name}}】{{form_title}} — 送信内容の確認',
        'intro_html' => '<p>「{{form_title}}」への送信を受け付けました。</p><p>ご記入内容は次のとおりです。</p>',
        'footer_html' => '',
    ],

    'email_verification' => [
        'subject' => '【{{site_name}}】メールアドレスの確認',
        'intro_html' => '<p>{{email}} 様</p><p>会員登録ありがとうございます。下のボタンからメールアドレスの確認を完了してください。</p>',
        'action_label' => 'メールアドレスを確認する',
        'action_url_hint' => 'ボタンがうまく動かない場合は、次の URL をブラウザに貼り付けてください。',
        'footer_html' => '<p>心当たりがない場合は、このメールを破棄してください。</p>',
    ],

    'withdrawal' => [
        'subject' => '【{{site_name}}】退会手続きが完了しました',
        'intro_html' => '<p>{{name}} 様</p><p>{{email}} の会員退会手続きが完了しました。ご利用ありがとうございました。</p>',
        'footer_html' => '<p>本メールは退会完了のお知らせです。返信の必要はありません。</p>',
    ],

    'admin_two_factor' => [
        'reset_subject' => '管理画面の二段階認証がリセットされました',
        'reset_line' => 'スーパーユーザが、あなたの管理画面の二段階認証をリセットしました。復旧コードは本人確認を行った連絡経路で受け取ってください。心当たりがない場合はサイト管理者へ連絡してください。',
        'restored_subject' => '管理画面の復旧コードが使われました',
        'restored_line' => 'あなたの管理アカウントで、スーパーユーザ発行の復旧コードが使われました。心当たりがない場合はサイト管理者へ連絡してください。',

        'regenerated_subject' => '管理画面のリカバリーコードを再発行しました',
        'regenerated_line' => '本人用リカバリーコードを再発行しました。以前のコードは利用できません。心当たりがない場合は、管理者へ連絡してください。',
        'security_recovery_used_subject' => 'リカバリーコードによる再認証がありました',
        'security_recovery_used_line' => '管理画面のセキュリティ操作で、本人用リカバリーコードが使われました。心当たりがない場合は、パスワードを変更してください。',

        'recovery_used_subject' => '管理画面のリカバリーコードが使われました',
        'recovery_used_line' => 'あなたの管理アカウントで、本人用リカバリーコードによるログインがありました。心当たりがない場合は、パスワードを変更し、残りのコードを再発行してください。',
        'enrollment_code_subject' => '管理画面の本人確認コード',
        'enrollment_code_line' => '管理画面の初回登録に使う確認コードは :code です。:minutes 分で無効になります。',
        'enrolled_subject' => '管理画面の二段階認証を登録しました',
        'enrolled_line' => '管理画面の認証アプリ登録が完了しました。表示されたリカバリーコードは、このメールには含まれていません。',
        'login_code_subject' => '管理画面のログイン確認コード',
        'login_code_line' => '管理画面へログインする確認コードは :code です。:minutes 分で無効になります。',
    ],

];
