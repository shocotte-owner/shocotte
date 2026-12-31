<?php

declare(strict_types=1);

namespace App\Domain\Article\Exceptions;

use RuntimeException;

/**
 * 公開可能な記事が存在しない
 */
final class ArticleNotFound extends RuntimeException {}
