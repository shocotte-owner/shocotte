<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Exceptions;

use RuntimeException;

/**
 * サイト初期化が許可されていない（本番ガード等）
 */
final class SiteInitializeNotAllowed extends RuntimeException {}
