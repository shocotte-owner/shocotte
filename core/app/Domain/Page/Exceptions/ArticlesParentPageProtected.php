<?php

declare(strict_types=1);

namespace App\Domain\Page\Exceptions;

use RuntimeException;

/** 親の記事一覧 Page は削除できない */
final class ArticlesParentPageProtected extends RuntimeException {}
