<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use PhpParser\Node;
use PhpParser\Node\Stmt\ClassConst;
use PHPStan\Analyser\Scope;
use PHPStan\Reflection\ClassReflection;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;

/**
 * クラス定数に PHP 8.3+ のネイティブ型宣言が無い場合をエラーにする
 *
 * @implements Rule<ClassConst>
 */
final class MissingClassConstantNativeTypeRule implements Rule
{
    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return ClassConst::class;
    }

    /**
     * 定数宣言を検査
     *
     * @param  ClassConst $node  解析対象ノード.
     * @param  Scope      $scope スコープ.
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        if (! $scope->isInClass()) {
            return [];
        }

        if ($node->type !== null) {
            return [];
        }

        /** @var ClassReflection $classReflection */
        $classReflection = $scope->getClassReflection();
        $className = $classReflection->getDisplayName();
        $errors = [];

        foreach ($node->consts as $const) {
            $errors[] = RuleErrorBuilder::message(sprintf(
                '定数 %s::%s にネイティブ型宣言が必要（例: public const string %s = ...）',
                $className,
                $const->name->toString(),
                $const->name->toString(),
            ))
                ->identifier('shocotte.missingConstantNativeType')
                ->build();
        }

        return $errors;
    }
}
