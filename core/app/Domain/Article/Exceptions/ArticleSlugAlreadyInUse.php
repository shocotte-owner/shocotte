<?php

declare(strict_types=1);

namespace App\Domain\Article\Exceptions;

use RuntimeException;

/**
 * 記事slugが既に使用されている
 */
final class ArticleSlugAlreadyInUse extends RuntimeException {}
