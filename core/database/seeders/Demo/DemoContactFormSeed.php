<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

/**
 * デモお問い合わせフォーム（ja+en）の共通定義
 *
 * DemoContentSeeder とテーマ別デモが同じ form_parts / success_message を載せる
 */
final class DemoContactFormSeed
{
    /**
     * form_parts（label / options は locale マップ）
     *
     * @return list<array<string, mixed>>
     */
    public static function formParts(): array
    {
        return [
            [
                'fieldKey' => 'name',
                'partType' => 'input_text',
                'label' => [
                    'ja' => 'お名前',
                    'en' => 'Name',
                ],
                'required' => true,
                'options' => null,
            ],
            [
                'fieldKey' => 'email',
                'partType' => 'input_email',
                'label' => [
                    'ja' => 'メールアドレス',
                    'en' => 'Email',
                ],
                'required' => true,
                'options' => null,
            ],
            [
                'fieldKey' => 'message',
                'partType' => 'textarea',
                'label' => [
                    'ja' => 'お問い合わせ内容',
                    'en' => 'Message',
                ],
                'required' => true,
                'options' => null,
            ],
            [
                'fieldKey' => 'source',
                'partType' => 'checkbox',
                'label' => [
                    'ja' => 'どこで当社を知りましたか？（複数選択可）',
                    'en' => 'How did you hear about us? Select all that apply.',
                ],
                'required' => true,
                'options' => [
                    'ja' => [
                        '検索エンジン',
                        'SNS',
                        'ご紹介',
                        'イベント・セミナー',
                        'その他',
                    ],
                    'en' => [
                        'Search engine',
                        'Social media',
                        'Referral',
                        'Event or seminar',
                        'Other',
                    ],
                ],
            ],
        ];
    }

    /**
     * 送信完了メッセージ（locale マップ）
     *
     * @return array{ja: string, en: string}
     */
    public static function successMessage(): array
    {
        return [
            'ja' => 'お問い合わせを受け付けました。担当者よりご連絡します。',
            'en' => 'Thank you. We have received your message and will respond shortly.',
        ];
    }

    /**
     * 送信者確認メール（デモ既定 ON・送信先は email パーツ）
     *
     * @return array{form_send_confirmation_email: bool, form_confirmation_email_field_key: string}
     */
    public static function confirmationMailAttributes(): array
    {
        return [
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ];
    }
}
