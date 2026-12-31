<?php

declare(strict_types=1);

return [
    /*
    | 同一オリジン運用（Next が /api をプロキシ）では CORS は基本不要だが、
    | 別オリジン開発時に Cookie 認証を通すため credentials を許可する
    */
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [env('SHOCOTTE_FRONT_URL', 'http://127.0.0.1:3000')],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,
];
