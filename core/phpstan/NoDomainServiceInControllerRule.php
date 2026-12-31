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
 * Controller が Domain Service をコンストラクタ注入することを禁止する
 *
 * @implements Rule<ClassMethod>
 */
final class NoDomainServiceInControllerRule implements Rule
{
    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return ClassMethod::class;
    }

    /**
     * Controller のコンストラクタ引数型を検査する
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
            || ! LayerClassNames::isController($class->getName())
            || $node->name->toString() !== '__construct'
        ) {
            return [];
        }

        $errors = [];
        foreach ($node->params as $param) {
            foreach (PhpStanTypeNames::from($param->type, $scope) as $fqcn) {
                if (! LayerClassNames::isDomainService($fqcn)) {
                    continue;
                }

                $errors[] = RuleErrorBuilder::message(
                    sprintf(
                        'Controller で Domain Service（%s）の注入は禁止。Action を経由する',
                        $fqcn,
                    ),
                )->identifier('shocotte.domainServiceInController')->build();
            }
        }

        return $errors;
    }
}
