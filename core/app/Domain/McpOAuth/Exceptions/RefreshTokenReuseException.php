<?php

declare(strict_types=1);

namespace App\Domain\McpOAuth\Exceptions;

use League\OAuth2\Server\Exception\OAuthServerException;

/**
 * 使用済み refresh token の再利用を通知する
 */
class RefreshTokenReuseException extends OAuthServerException {}
