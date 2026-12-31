<?php

declare(strict_types=1);

namespace App\Domain\Page\Exceptions;

use RuntimeException;

/** 404 専用 Page は通常の pages API から変更・削除できない */
final class NotFoundPageProtected extends RuntimeException {}
