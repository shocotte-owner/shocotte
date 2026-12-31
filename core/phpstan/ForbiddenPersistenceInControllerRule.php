<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use Illuminate\Database\Eloquent\Model;
use PhpParser\Node;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Reflection\ReflectionProvider;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;

/**
 * Controller 内での Eloquent query / DB 静的呼び出しを禁止する
 *
 * @implements Rule<StaticCall>
 */
final class ForbiddenPersistenceInControllerRule implements Rule
{
    /** @var list<string> */
    private const array FORBIDDEN_MODEL_METHODS = [
        // query entry
        'query',
        'newQuery',

        // read
        'all',
        'find',
        'findMany',
        'findOrFail',
        'first',
        'firstOrFail',
        'firstWhere',
        'sole',
        'get',
        'paginate',
        'simplePaginate',
        'cursorPaginate',
        'cursor',
        'pluck',
        'value',
        'count',
        'exists',
        'doesntExist',

        // conditions
        'where',
        'orWhere',
        'whereIn',
        'whereNotIn',
        'whereNull',
        'whereNotNull',
        'whereBetween',
        'whereNotBetween',

        // relations / scopes
        'with',
        'withCount',
        'withExists',
        'withTrashed',
        'onlyTrashed',
        'withoutTrashed',

        // order
        'orderBy',
        'latest',
        'oldest',
        'inRandomOrder',

        // write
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
        'destroy',
        'forceDestroy',
        'truncate',

        // aggregate
        'sum',
        'avg',
        'average',
        'min',
        'max',

        // bulk / iteration
        'chunk',
        'chunkById',
        'lazy',
        'lazyById',
        'each',
    ];

    /**
     * 依存注入
     *
     * @param  ReflectionProvider $reflectionProvider クラス反射.
     */
    public function __construct(private readonly ReflectionProvider $reflectionProvider) {}

    /**
     * 解析対象ノード型
     */
    public function getNodeType(): string
    {
        return StaticCall::class;
    }

    /**
     * 静的呼び出しを検査
     *
     * @param  StaticCall $node  解析対象ノード.
     * @param  Scope      $scope スコープ.
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->isController($scope)) {
            return [];
        }

        if (! $node->class instanceof Name) {
            return [];
        }

        $className = $scope->resolveName($node->class);

        if ($this->isDbFacade($className)) {
            return [
                RuleErrorBuilder::message('Controller 内で DB 静的呼び出しは禁止。Action または Domain Service に委譲する')
                    ->identifier('shocotte.persistenceInController')
                    ->build(),
            ];
        }

        if (! $node->name instanceof Identifier) {
            return [];
        }

        $method = $node->name->toString();
        if (! in_array($method, self::FORBIDDEN_MODEL_METHODS, true)) {
            return [];
        }

        if (! $this->isEloquentModel($className)) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf('Controller 内で %s::%s() は禁止。Action または Domain Service に委譲する', $className, $method))
                ->identifier('shocotte.persistenceInController')
                ->build(),
        ];
    }

    /**
     * Controller クラスか
     *
     * @param  Scope $scope スコープ.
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
     * DB ファサードか
     *
     * @param  string $className クラス名.
     */
    private function isDbFacade(string $className): bool
    {
        return $className === 'Illuminate\Support\Facades\DB'
            || str_ends_with($className, '\\DB');
    }

    /**
     * Eloquent Model サブクラスか
     *
     * @param  string $className クラス名.
     */
    private function isEloquentModel(string $className): bool
    {
        if (! $this->reflectionProvider->hasClass($className)) {
            return false;
        }

        return $this->reflectionProvider->getClass($className)->is(Model::class);
    }
}
