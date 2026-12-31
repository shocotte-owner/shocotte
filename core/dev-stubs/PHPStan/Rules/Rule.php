<?php

declare(strict_types=1);

namespace PHPStan\Rules;

use PhpParser\Node;
use PHPStan\Analyser\Scope;

/**
 * IDE stub（実行時は phpstan.phar が正）
 *
 * @template TNodeType of Node
 */
interface Rule
{
    public function getNodeType(): string;

    /** @return list<RuleError> */
    public function processNode(Node $node, Scope $scope): array;
}
