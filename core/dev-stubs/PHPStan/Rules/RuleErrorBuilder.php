<?php

declare(strict_types=1);

namespace PHPStan\Rules;

/** IDE stub（実行時は phpstan.phar が正） */
final class RuleErrorBuilder
{
    public static function message(string $message): self
    {
        return new self;
    }

    public function identifier(string $identifier): self
    {
        return $this;
    }

    public function build(): RuleError
    {
        return new class implements RuleError {};
    }
}
