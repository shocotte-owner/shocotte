<?php

declare(strict_types=1);

$publicPath = getcwd();

$uri = urldecode(
    parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? ''
);

// /storage/* は Laravel 経由で Range 対応配信する（php artisan serve の静的配信は Range 非対応）
if ($uri !== '/' && file_exists($publicPath.$uri) && ! str_starts_with($uri, '/storage/')) {
    return false;
}

// 実ファイルがあると PHP 組み込みサーバーが SCRIPT_NAME をメディアパスに差し替える。
// そのまま index.php に渡すと Laravel のルーティングが 404 になるため正規化する。
if (str_starts_with($uri, '/storage/')) {
    $_SERVER['SCRIPT_NAME'] = '/index.php';
    $_SERVER['SCRIPT_FILENAME'] = $publicPath.'/index.php';
}

$formattedDateTime = date('D M j H:i:s Y');

$requestMethod = $_SERVER['REQUEST_METHOD'];
$remoteAddress = $_SERVER['REMOTE_ADDR'].':'.$_SERVER['REMOTE_PORT'];

file_put_contents('php://stdout', "[$formattedDateTime] $remoteAddress [$requestMethod] URI: $uri\n");

require_once $publicPath.'/index.php';
