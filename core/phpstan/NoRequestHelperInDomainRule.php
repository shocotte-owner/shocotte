<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use PhpParser\Node;
use PhpParser\Node\Expr\FuncCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;

/**
 * Domain 層での request() / Request Facade による HTTP 文脈取得を禁止する
 *
 * Request 型の引数や、渡されたインスタンスのメソッド呼び出しは許可する
 *
 * @implements Rule<Node>
 */
final class NoRequestHelperInDomainRule implements Rule
{
    private const string REQUEST_FACADE = 'Illuminate\Support\Facades\Request';

    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return Node::class;
    }

    /**
     * Domain 内の HTTP グローバル参照を検査する
     *
     * @param  Node  $node  解析対象ノード
     * @param  Scope $scope スコープ
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        $class = $scope->getClassReflection();
        if ($class === null || ! LayerClassNames::isDomain($class->getName())) {
            return [];
        }

        if ($node instanceof FuncCall && $node->name instanceof Name) {
            if (strtolower($node->name->toString()) === 'request') {
                return [
                    RuleErrorBuilder::message(
                        'Domain で request() は禁止。HTTP 文脈は引数で受け取る',
                    )->identifier('shocotte.requestHelperInDomain')->build(),
                ];
            }
        }

        if (
            $node instanceof StaticCall
            && $node->class instanceof Name
            && $node->name instanceof Identifier
        ) {
            $className = $scope->resolveName($node->class);
            if ($className === self::REQUEST_FACADE) {
                return [
                    RuleErrorBuilder::message(
                        sprintf(
                            'Domain で %s::%s() は禁止。HTTP 文脈は引数で受け取る',
                            $className,
                            $node->name->toString(),
                        ),
                    )->identifier('shocotte.requestFacadeInDomain')->build(),
                ];
            }
        }

        return [];
    }
}
