<?php

declare(strict_types=1);

namespace PHPStan\Reflection;

/** IDE stub（実行時は phpstan.phar が正） */
interface ReflectionProvider
{
    public function hasClass(string $className): bool;

    public function getClass(string $className): ClassReflection;
}
