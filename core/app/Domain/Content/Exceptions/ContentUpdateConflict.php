<?php

declare(strict_types=1);

namespace App\Domain\Content\Exceptions;

use RuntimeException;

/**
 * 記事・固定ページ更新で Wire の updatedAt が DB と一致しない
 */
final class ContentUpdateConflict extends RuntimeException {}
