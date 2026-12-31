<?php

declare(strict_types=1);

namespace Shocotte\PhpStan;

use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\Request;
use Illuminate\Pagination\AbstractPaginator;
use PhpParser\Node;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Reflection\ReflectionProvider;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\Type;

/**
 * HTTP Resource を計算済みデータの Wire 変換だけに限定する
 *
 * @implements Rule<Node>
 */
final class HttpResourcePurityRule implements Rule
{
    /** @var list<string> */
    private const array MODEL_READ_METHODS = [
        'getAttribute',
        'getAttributes',
        'getKey',
        'getKeyName',
        'getMorphClass',
        'getRawOriginal',
        'getOriginal',
        'relationLoaded',
    ];

    /** @var list<string> */
    private const array PAGINATOR_MUTATORS = [
        'appends',
        'fragment',
        'onEachSide',
        'setCollection',
        'setPageName',
        'through',
        'withPath',
    ];

    /** @var list<string> */
    private const array REQUEST_MUTATORS = [
        'merge',
        'mergeIfMissing',
        'offsetSet',
        'replace',
        'setJson',
        'setRequestLocale',
        'setRouteResolver',
        'setUserResolver',
    ];

    /** @var list<string> */
    private const array IO_TYPES = [
        'Illuminate\Cache\Repository',
        'Illuminate\Contracts\Cache\Repository',
        'Illuminate\Contracts\Filesystem\Filesystem',
        'Illuminate\Database\Connection',
        'Illuminate\Database\ConnectionInterface',
        'Illuminate\Filesystem\Filesystem',
        'Illuminate\Http\Client\Factory',
        'Illuminate\Http\Client\PendingRequest',
        'Illuminate\Mail\Mailer',
        'Illuminate\Support\Facades\Cache',
        'Illuminate\Support\Facades\DB',
        'Illuminate\Support\Facades\File',
        'Illuminate\Support\Facades\Http',
        'Illuminate\Support\Facades\Mail',
        'Illuminate\Support\Facades\Storage',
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
        return Node::class;
    }

    /**
     * Resource 内の依存と呼び出しを検査する
     *
     * @param  Node  $node  解析対象ノード.
     * @param  Scope $scope スコープ.
     * @return list<RuleError>
     */
    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->isHttpResource($scope)) {
            return [];
        }

        if ($node instanceof Name && $this->isForbiddenDomainClass($scope->resolveName($node))) {
            return [$this->error(
                sprintf('HTTP Resource から %s への依存は禁止。Controller で計算済み DTO を渡す', $scope->resolveName($node)),
                'shocotte.httpResourceDomainDependency',
            )];
        }

        if ($node instanceof StaticCall) {
            return $this->checkStaticCall($node, $scope);
        }

        if ($node instanceof MethodCall) {
            return $this->checkMethodCall($node, $scope);
        }

        return [];
    }

    /**
     * 静的呼び出しを検査する
     *
     * @return list<RuleError>
     */
    private function checkStaticCall(StaticCall $call, Scope $scope): array
    {
        if (! $call->class instanceof Name || ! $call->name instanceof Identifier) {
            return [];
        }

        $class = $scope->resolveName($call->class);
        $method = $call->name->toString();

        if ($this->isForbiddenDomainClass($class)) {
            return [$this->error(
                sprintf('HTTP Resource から %s::%s() の呼び出しは禁止', $class, $method),
                'shocotte.httpResourceDomainCall',
            )];
        }

        if ($this->classIsAny($class, [Model::class, EloquentBuilder::class, QueryBuilder::class, Relation::class])) {
            return [$this->persistenceError($class.'::'.$method.'()')];
        }

        if ($this->classIsAny($class, self::IO_TYPES)) {
            return [$this->ioError($class.'::'.$method.'()')];
        }

        return [];
    }

    /**
     * インスタンス呼び出しを検査する
     *
     * @return list<RuleError>
     */
    private function checkMethodCall(MethodCall $call, Scope $scope): array
    {
        if (! $call->name instanceof Identifier) {
            return [];
        }

        $method = $call->name->toString();
        $type = $scope->getType($call->var);

        foreach ($type->getObjectClassNames() as $class) {
            if ($this->isForbiddenDomainClass($class)) {
                return [$this->error(
                    sprintf('HTTP Resource から %s::%s() の呼び出しは禁止', $class, $method),
                    'shocotte.httpResourceDomainCall',
                )];
            }
        }

        if ($this->isType($type, [EloquentBuilder::class, QueryBuilder::class, Relation::class])) {
            return [$this->persistenceError($method.'()')];
        }

        if ($this->isType($type, [Model::class]) && ! in_array($method, self::MODEL_READ_METHODS, true)) {
            return [$this->persistenceError('Model->'.$method.'()')];
        }

        if (
            $this->isType($type, [AbstractPaginator::class])
            && in_array($method, self::PAGINATOR_MUTATORS, true)
        ) {
            return [$this->mutationError('Paginator->'.$method.'()')];
        }

        if ($this->isType($type, [Request::class]) && in_array($method, self::REQUEST_MUTATORS, true)) {
            return [$this->mutationError('Request->'.$method.'()')];
        }

        if ($this->isType($type, self::IO_TYPES)) {
            return [$this->ioError($method.'()')];
        }

        return [];
    }

    /**
     * HTTP Resource クラス内か
     */
    private function isHttpResource(Scope $scope): bool
    {
        $class = $scope->getClassReflection();

        return $class !== null && str_starts_with($class->getName(), 'App\Http\Resources\\');
    }

    /**
     * 禁止する Domain 層クラスか
     */
    private function isForbiddenDomainClass(string $class): bool
    {
        return preg_match('/^App\\\\Domain\\\\[^\\\\]+\\\\(?:Actions|Services|Policies)\\\\/', ltrim($class, '\\')) === 1;
    }

    /**
     * 推論型が指定クラスのいずれかか
     *
     * @param  Type         $type     PHPStan 型.
     * @param  list<string> $classes 基底クラスまたはインターフェース.
     */
    private function isType(Type $type, array $classes): bool
    {
        foreach ($type->getObjectClassNames() as $class) {
            if ($this->classIsAny($class, $classes)) {
                return true;
            }
        }

        return false;
    }

    /**
     * クラスが指定クラスのいずれかを継承・実装するか
     *
     * @param  string       $class   検査対象クラス.
     * @param  list<string> $classes 基底クラスまたはインターフェース.
     */
    private function classIsAny(string $class, array $classes): bool
    {
        foreach ($classes as $expected) {
            if ($class === $expected) {
                return true;
            }

            if (
                $this->reflectionProvider->hasClass($class)
                && $this->reflectionProvider->getClass($class)->is($expected)
            ) {
                return true;
            }
        }

        return false;
    }

    /**
     * 永続化違反
     */
    private function persistenceError(string $call): RuleError
    {
        return $this->error(
            sprintf('HTTP Resource 内で Eloquent query / Model メソッド %s は禁止。計算済み DTO/Model プロパティを読む', $call),
            'shocotte.httpResourcePersistence',
        );
    }

    /**
     * 入力変更違反
     */
    private function mutationError(string $call): RuleError
    {
        return $this->error(
            sprintf('HTTP Resource 内で %s による Paginator/入力オブジェクトの変更は禁止', $call),
            'shocotte.httpResourceInputMutation',
        );
    }

    /**
     * I/O 違反
     */
    private function ioError(string $call): RuleError
    {
        return $this->error(
            sprintf('HTTP Resource 内で I/O 呼び出し %s は禁止。Controller/Action 側で完了させる', $call),
            'shocotte.httpResourceIo',
        );
    }

    /**
     * 規則エラーを作る
     */
    private function error(string $message, string $identifier): RuleError
    {
        return RuleErrorBuilder::message($message)->identifier($identifier)->build();
    }
}
