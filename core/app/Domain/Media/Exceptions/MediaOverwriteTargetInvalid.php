<?php

declare(strict_types=1);

namespace App\Domain\Media\Exceptions;

use RuntimeException;

/**
 * overwrite 取込で上書き先メディアが不正または見つからない
 */
final class MediaOverwriteTargetInvalid extends RuntimeException {}
