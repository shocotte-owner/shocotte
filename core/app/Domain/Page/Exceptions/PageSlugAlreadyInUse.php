<?php

declare(strict_types=1);

namespace App\Domain\Page\Exceptions;

use RuntimeException;

/**
 * 固定ページslugが既に使用されている
 */
final class PageSlugAlreadyInUse extends RuntimeException {}
