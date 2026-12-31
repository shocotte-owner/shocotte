<?php

declare(strict_types=1);

namespace App\Domain\Article\Exceptions;

use RuntimeException;

/**
 * 記事表示順を取得した後に別の並べ替えが保存された
 */
final class ArticleOrderConflict extends RuntimeException {}
