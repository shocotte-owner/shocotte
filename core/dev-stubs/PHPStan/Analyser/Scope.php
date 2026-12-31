<?php

declare(strict_types=1);

namespace PHPStan\Analyser;

use PhpParser\Node\Expr;
use PhpParser\Node\Name;
use PHPStan\Reflection\ClassReflection;
use PHPStan\Type\Type;

/** IDE stub（実行時は phpstan.phar が正） */
interface Scope
{
    public function isInClass(): bool;

    public function getClassReflection(): ?ClassReflection;

    public function resolveName(Name $name): string;

    public function getType(Expr $node): Type;

    public function getNativeType(Expr $expr): Type;

    public function getVariableType(string $variableName): Type;
}
