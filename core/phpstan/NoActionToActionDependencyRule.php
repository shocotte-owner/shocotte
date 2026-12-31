<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use PhpParser\Node;
use PhpParser\Node\Stmt\ClassMethod;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;

/**
 * Domain Action が別の Domain Action をコンストラクタ注入することを禁止する
 *
 * @implements Rule<ClassMethod>
 */
final class NoActionToActionDependencyRule implements Rule
{
    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return ClassMethod::class;
    }

    /**
     * Domain Action のコンストラクタ引数型を検査する
     *
     * @param  ClassMethod $node  解析対象ノード
     * @param  Scope       $scope スコープ
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        $class = $scope->getClassReflection();
        if (
            $class === null
            || ! LayerClassNames::isDomainAction($class->getName())
            || $node->name->toString() !== '__construct'
        ) {
            return [];
        }

        $errors = [];
        foreach ($node->params as $param) {
            foreach (PhpStanTypeNames::from($param->type, $scope) as $fqcn) {
                if (! LayerClassNames::isDomainAction($fqcn)) {
                    continue;
                }

                $errors[] = RuleErrorBuilder::message(
                    sprintf(
                        'Domain Action が別 Action（%s）に依存するのは禁止。共有処理は Service へ移す',
                        $fqcn,
                    ),
                )->identifier('shocotte.actionDependsOnAction')->build();
            }
        }

        return $errors;
    }
}
