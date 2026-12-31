<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Database\Query\Builder as QueryBuilder;
use PhpParser\Node;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Identifier;
use PHPStan\Analyser\Scope;
use PHPStan\Reflection\ReflectionProvider;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\Type;

/**
 * Controller 内で Model / Builder / Relation のインスタンスメソッド呼び出しを禁止する
 *
 * @implements Rule<MethodCall>
 */
final class NoControllerModelMethodCallRule implements Rule
{
    /** @var list<string> */
    private const array FORBIDDEN_MODEL_INSTANCE_METHODS = [
        'save',
        'saveQuietly',
        'update',
        'updateQuietly',
        'delete',
        'deleteQuietly',
        'forceDelete',
        'forceDeleteQuietly',
        'restore',
        'restoreQuietly',
        'push',
        'pushQuietly',
        'fill',
        'forceFill',
        'load',
        'loadMissing',
        'loadCount',
        'loadExists',
        'refresh',
        'fresh',
    ];

    /** @var list<string> */
    private const array FORBIDDEN_RELATION_METHODS = [
        'sync',
        'syncWithPivotValues',
        'syncWithoutDetaching',
        'attach',
        'detach',
        'toggle',
        'updateExistingPivot',
        'save',
        'saveMany',
        'create',
        'createMany',
        'make',
        'makeMany',
        'update',
        'delete',
        'forceDelete',
        'restore',
        'associate',
        'dissociate',
        'get',
        'first',
        'firstOrFail',
        'paginate',
        'simplePaginate',
        'cursorPaginate',
        'count',
        'exists',
        'doesntExist',
        'pluck',
        'value',
    ];

    /** @var list<string> */
    private const array FORBIDDEN_BUILDER_METHODS = [
        'get',
        'first',
        'firstOrFail',
        'sole',
        'paginate',
        'simplePaginate',
        'cursorPaginate',
        'cursor',
        'pluck',
        'value',
        'count',
        'exists',
        'doesntExist',
        'where',
        'orWhere',
        'whereIn',
        'whereNotIn',
        'whereNull',
        'whereNotNull',
        'whereBetween',
        'whereNotBetween',
        'with',
        'withCount',
        'withExists',
        'has',
        'whereHas',
        'orWhereHas',
        'doesntHave',
        'whereDoesntHave',
        'orderBy',
        'latest',
        'oldest',
        'inRandomOrder',
        'create',
        'forceCreate',
        'firstOrCreate',
        'firstOrNew',
        'updateOrCreate',
        'update',
        'upsert',
        'insert',
        'insertOrIgnore',
        'insertGetId',
        'delete',
        'forceDelete',
        'truncate',
        'sum',
        'avg',
        'average',
        'min',
        'max',
        'chunk',
        'chunkById',
        'lazy',
        'lazyById',
        'each',
    ];

    /**
     * 依存注入
     *
     * @param  ReflectionProvider  $reflectionProvider  クラス反射.
     */
    public function __construct(private readonly ReflectionProvider $reflectionProvider) {}

    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return MethodCall::class;
    }

    /**
     * インスタンスメソッド呼び出しを検査
     *
     * @param  MethodCall  $node  解析対象ノード.
     * @param  Scope  $scope  スコープ.
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->isController($scope)) {
            return [];
        }

        if (! $node->name instanceof Identifier) {
            return [];
        }

        $methodName = $node->name->toString();
        $targetType = $scope->getType($node->var);

        if ($this->isModelType($targetType) && in_array($methodName, self::FORBIDDEN_MODEL_INSTANCE_METHODS, true)) {
            return [
                RuleErrorBuilder::message(sprintf(
                    'Controller 内で Model インスタンスの %s() は禁止。Action または Domain Service に委譲する',
                    $methodName,
                ))
                    ->identifier('shocotte.modelMethodInController')
                    ->build(),
            ];
        }

        if ($this->isRelationType($targetType) && in_array($methodName, self::FORBIDDEN_RELATION_METHODS, true)) {
            return [
                RuleErrorBuilder::message(sprintf(
                    'Controller 内で Relation の %s() は禁止。Action または Domain Service に委譲する',
                    $methodName,
                ))
                    ->identifier('shocotte.relationMethodInController')
                    ->build(),
            ];
        }

        if ($this->isBuilderType($targetType) && in_array($methodName, self::FORBIDDEN_BUILDER_METHODS, true)) {
            return [
                RuleErrorBuilder::message(sprintf(
                    'Controller 内で Builder の %s() は禁止。Action または Domain Service に委譲する',
                    $methodName,
                ))
                    ->identifier('shocotte.builderMethodInController')
                    ->build(),
            ];
        }

        return [];
    }

    /**
     * Controller クラスか
     *
     * @param  Scope  $scope  スコープ.
     */
    private function isController(Scope $scope): bool
    {
        $class = $scope->getClassReflection();
        if ($class === null) {
            return false;
        }

        return str_contains($class->getName(), '\\Http\\Controllers\\');
    }

    /**
     * Eloquent Model 型か
     *
     * @param  Type  $type  PHPStan の Type.
     */
    private function isModelType(Type $type): bool
    {
        return $this->isInstanceOfAny($type, [Model::class]);
    }

    /**
     * Eloquent Relation 型か
     *
     * @param  Type  $type  PHPStan の Type.
     */
    private function isRelationType(Type $type): bool
    {
        return $this->isInstanceOfAny($type, [Relation::class]);
    }

    /**
     * Query / Eloquent Builder 型か
     *
     * @param  Type  $type  PHPStan の Type.
     */
    private function isBuilderType(Type $type): bool
    {
        return $this->isInstanceOfAny($type, [EloquentBuilder::class, QueryBuilder::class]);
    }

    /**
     * PHPStan が推論した型が指定クラスの子孫か
     *
     * @param  Type  $type  PHPStan の Type.
     * @param  list<class-string>  $expectedClasses  期待する基底クラス.
     */
    private function isInstanceOfAny(Type $type, array $expectedClasses): bool
    {
        foreach ($type->getObjectClassNames() as $className) {
            if (! $this->reflectionProvider->hasClass($className)) {
                continue;
            }

            $classReflection = $this->reflectionProvider->getClass($className);

            foreach ($expectedClasses as $expectedClass) {
                if ($classReflection->is($expectedClass)) {
                    return true;
                }
            }
        }

        return false;
    }
}
