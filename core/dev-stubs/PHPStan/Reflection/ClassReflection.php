<?php

declare(strict_types=1);

namespace PHPStan\Reflection;

/** IDE stub（実行時は phpstan.phar が正） */
interface ClassReflection
{
    public function getName(): string;

    public function getDisplayName(): string;

    public function is(string $className): bool;
}
