<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use PhpParser\Node\ComplexType;
use PhpParser\Node\Identifier;
use PhpParser\Node\IntersectionType;
use PhpParser\Node\Name;
use PhpParser\Node\NullableType;
use PhpParser\Node\UnionType;
use PHPStan\Analyser\Scope;

/**
 * コンストラクタ引数などの型名解決
 */
final class PhpStanTypeNames
{
    /**
     * 型ノードから解決済みクラス名を列挙する
     *
     * @return list<string>
     */
    public static function from(
        Identifier|Name|ComplexType|null $type,
        Scope $scope,
    ): array {
        if ($type === null || $type instanceof Identifier) {
            return [];
        }

        if ($type instanceof Name) {
            return [$scope->resolveName($type)];
        }

        if ($type instanceof NullableType) {
            return self::from($type->type, $scope);
        }

        if ($type instanceof UnionType || $type instanceof IntersectionType) {
            $names = [];
            foreach ($type->types as $inner) {
                $names = [...$names, ...self::from($inner, $scope)];
            }

            return $names;
        }

        return [];
    }
}
