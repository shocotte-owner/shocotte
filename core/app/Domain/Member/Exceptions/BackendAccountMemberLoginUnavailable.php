<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * バックエンドアカウントでは会員ログインできない
 */
final class BackendAccountMemberLoginUnavailable extends RuntimeException {}
