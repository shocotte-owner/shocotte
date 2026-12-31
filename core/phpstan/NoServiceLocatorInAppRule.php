<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use PhpParser\Node;
use PhpParser\Node\Expr\FuncCall;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;

/**
 * app配下でのService Locator利用を禁止する
 *
 * @implements Rule<Node>
 */
final class NoServiceLocatorInAppRule implements Rule
{
    /** @var list<string> */
    private const array CONTAINER_CLASSES = [
        'Illuminate\Container\Container',
        'Illuminate\Contracts\Container\Container',
        'Illuminate\Contracts\Foundation\Application',
        'Illuminate\Foundation\Application',
        'Illuminate\Support\Facades\App',
    ];

    /** @var list<string> */
    private const array CONTAINER_METHODS = ['get', 'make', 'resolve'];

    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return Node::class;
    }

    /**
     * app配下の依存解決呼び出しを検査する
     *
     * @param Node  $node  解析対象ノード.
     * @param Scope $scope スコープ.
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->isAppFile($scope)) {
            return [];
        }

        if ($node instanceof FuncCall && $node->name instanceof Name && $node->getArgs() !== []) {
            $helper = strtolower($node->name->toString());
            if (in_array($helper, ['app', 'resolve'], true)) {
                return [$this->error($helper.'()')];
            }
        }

        if (
            $node instanceof StaticCall
            && $node->class instanceof Name
            && $node->name instanceof Identifier
            && in_array($scope->resolveName($node->class), self::CONTAINER_CLASSES, true)
            && in_array($node->name->toString(), self::CONTAINER_METHODS, true)
        ) {
            return [$this->error($scope->resolveName($node->class).'::'.$node->name->toString().'()')];
        }

        if (
            $node instanceof MethodCall
            && $node->name instanceof Identifier
            && in_array($node->name->toString(), self::CONTAINER_METHODS, true)
            && $this->isContainerType($scope, $node)
        ) {
            return [$this->error($node->name->toString().'()')];
        }

        return [];
    }

    /**
     * app配下のファイルか
     */
    private function isAppFile(Scope $scope): bool
    {
        return str_contains(str_replace('\\', '/', $scope->getFile()), '/app/');
    }

    /**
     * 呼び出し元がコンテナまたはApplicationか
     */
    private function isContainerType(Scope $scope, MethodCall $call): bool
    {
        $type = $scope->getType($call->var);

        foreach (self::CONTAINER_CLASSES as $class) {
            if ((new ObjectType($class))->isSuperTypeOf($type)->yes()) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param string $call 禁止呼び出し
     */
    private function error(string $call): RuleError
    {
        return RuleErrorBuilder::message(
            sprintf('app配下で%sによる依存解決は禁止。コンストラクタまたはメソッドDIで依存を明示する', $call),
        )->identifier('shocotte.serviceLocatorInApp')->build();
    }
}
