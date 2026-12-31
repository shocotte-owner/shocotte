<?php

declare(strict_types=1);

namespace App\Domain\Page\Exceptions;

use RuntimeException;

/**
 * 公開可能な固定ページが存在しない
 */
final class PageNotFound extends RuntimeException {}
