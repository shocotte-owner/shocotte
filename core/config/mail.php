<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | 既定 mailer
    |--------------------------------------------------------------------------
    | MAIL_MAILER で切替。アプリの Notification / Mailable はここを知らない
    */
    'default' => env('MAIL_MAILER', 'smtp'),

    /*
    |--------------------------------------------------------------------------
    | mailer 定義
    |--------------------------------------------------------------------------
    | HTTP 系（mailgun / ses / postmark / resend）を使うときは、導入側が当該
    | Symfony / AWS / Resend パッケージを composer require する
    */
    'mailers' => [
        'smtp' => [
            'transport' => 'smtp',
            'scheme' => env('MAIL_SCHEME'),
            'url' => env('MAIL_URL'),
            'host' => env('MAIL_HOST', '127.0.0.1'),
            'port' => env('MAIL_PORT', 2525),
            'username' => env('MAIL_USERNAME'),
            'password' => env('MAIL_PASSWORD'),
            'timeout' => null,
            'local_domain' => env(
                'MAIL_EHLO_DOMAIN',
                parse_url((string) env('APP_URL', 'http://localhost'), PHP_URL_HOST),
            ),
        ],
        'mailgun' => [
            'transport' => 'mailgun',
        ],
        'ses' => [
            'transport' => 'ses',
        ],
        'ses-v2' => [
            'transport' => 'ses-v2',
        ],
        'postmark' => [
            'transport' => 'postmark',
        ],
        'resend' => [
            'transport' => 'resend',
        ],
        'sendmail' => [
            'transport' => 'sendmail',
            'path' => env('MAIL_SENDMAIL_PATH', '/usr/sbin/sendmail -bs -i'),
        ],
        'log' => [
            'transport' => 'log',
            'channel' => env('MAIL_LOG_CHANNEL'),
        ],
        'array' => [
            'transport' => 'array',
        ],
        'failover' => [
            'transport' => 'failover',
            'mailers' => [
                'smtp',
                'log',
            ],
            'retry_after' => 60,
        ],
        'roundrobin' => [
            'transport' => 'roundrobin',
            'mailers' => [
                'ses',
                'postmark',
            ],
            'retry_after' => 60,
        ],
    ],

    'from' => [
        'address' => env('MAIL_FROM_ADDRESS', 'no-reply@example.com'),
        'name' => env('MAIL_FROM_NAME', env('APP_NAME', 'Shocotte')),
    ],
];
