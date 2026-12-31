<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

/**
 * 製品コードとレイヤ規則 fixture のクラス名判定
 */
final class LayerClassNames
{
    /**
     * Domain 層のクラスか（製品または LayerRules fixture）
     */
    public static function isDomain(string $fqcn): bool
    {
        return str_starts_with($fqcn, 'App\\Domain\\')
            || str_starts_with($fqcn, 'Tests\\Fixtures\\LayerRules\\Domain\\');
    }

    /**
     * Controller クラスか
     */
    public static function isController(string $fqcn): bool
    {
        return str_contains($fqcn, '\\Http\\Controllers\\');
    }

    /**
     * Domain Service の FQCN か
     */
    public static function isDomainService(string $fqcn): bool
    {
        return preg_match(
            '/^(?:App|Tests\\\\Fixtures\\\\LayerRules)\\\\Domain\\\\[^\\\\]+\\\\Services\\\\/',
            $fqcn,
        ) === 1;
    }

    /**
     * Domain Action の FQCN か
     */
    public static function isDomainAction(string $fqcn): bool
    {
        return preg_match(
            '/^(?:App|Tests\\\\Fixtures\\\\LayerRules)\\\\Domain\\\\[^\\\\]+\\\\Actions\\\\/',
            $fqcn,
        ) === 1;
    }
}
