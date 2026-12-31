<?php

declare(strict_types=1);

namespace Shocotte\Sniffs\HttpResources;

use PHP_CodeSniffer\Files\File;
use PHP_CodeSniffer\Sniffs\Sniff;

/**
 * HTTP Resource を計算済みデータの Wire 変換だけに限定する
 */
final class PuritySniff implements Sniff
{
    /** @var list<string> */
    private const array INPUT_MUTATORS = [
        'appends',
        'fragment',
        'merge',
        'mergeIfMissing',
        'offsetSet',
        'onEachSide',
        'replace',
        'setCollection',
        'setJson',
        'setPageName',
        'setRequestLocale',
        'setRouteResolver',
        'setUserResolver',
        'through',
        'withPath',
    ];

    /** @var list<string> */
    private const array ELOQUENT_STATIC_METHODS = [
        'all',
        'count',
        'create',
        'cursor',
        'cursorPaginate',
        'delete',
        'destroy',
        'exists',
        'find',
        'findMany',
        'findOrFail',
        'first',
        'firstOrFail',
        'get',
        'paginate',
        'pluck',
        'query',
        'simplePaginate',
        'update',
        'value',
        'where',
    ];

    /** @var list<string> */
    private const array IO_FACADES = ['Cache', 'DB', 'File', 'Http', 'Mail', 'Storage'];

    /**
     * @return array<int, int|string>
     */
    public function register(): array
    {
        return [T_OPEN_TAG, T_OBJECT_OPERATOR, T_NULLSAFE_OBJECT_OPERATOR, T_DOUBLE_COLON];
    }

    /**
     * Resource の禁止依存・呼び出しを検査する
     *
     * @param  File    $phpcsFile 検査対象ファイル.
     * @param  integer $stackPtr  トークン位置.
     */
    public function process(File $phpcsFile, $stackPtr): void
    {
        if (! $this->isHttpResource($phpcsFile)) {
            return;
        }

        $tokens = $phpcsFile->getTokens();
        if ($tokens[$stackPtr]['code'] === T_OPEN_TAG) {
            $this->checkDomainDependencies($phpcsFile);

            return;
        }

        $methodPtr = $phpcsFile->findNext(T_STRING, $stackPtr + 1, $stackPtr + 3);
        if ($methodPtr === false) {
            return;
        }

        $method = $tokens[$methodPtr]['content'];
        if (
            $tokens[$stackPtr]['code'] !== T_DOUBLE_COLON
            && in_array($method, self::INPUT_MUTATORS, true)
        ) {
            $phpcsFile->addError(
                "HTTP Resource 内で {$method}() による Paginator/入力オブジェクトの変更は禁止",
                $stackPtr,
                'InputMutation',
            );

            return;
        }

        if ($tokens[$stackPtr]['code'] === T_DOUBLE_COLON) {
            $this->checkStaticCall($phpcsFile, $stackPtr, $method);
        }
    }

    /**
     * HTTP Resource ファイルか
     *
     * @param File $phpcsFile 検査対象ファイル.
     */
    private function isHttpResource(File $phpcsFile): bool
    {
        $path = str_replace('\\', '/', $phpcsFile->getFilename());
        if (str_contains($path, '/app/Http/Resources/')) {
            return true;
        }

        $tokens = $phpcsFile->getTokens();
        $namespacePtr = $phpcsFile->findNext(T_NAMESPACE, 0);
        if ($namespacePtr === false) {
            return false;
        }

        $end = $phpcsFile->findNext([T_SEMICOLON, T_OPEN_CURLY_BRACKET], $namespacePtr + 1);
        if ($end === false) {
            return false;
        }

        $namespace = '';
        for ($ptr = $namespacePtr + 1; $ptr < $end; $ptr++) {
            $namespace .= $tokens[$ptr]['content'];
        }

        return str_starts_with(trim($namespace), 'App\Http\Resources');
    }

    /**
     * Actions/Services/Policies への use 依存を検査する
     *
     * @param File $phpcsFile 検査対象ファイル.
     */
    private function checkDomainDependencies(File $phpcsFile): void
    {
        foreach ($this->imports($phpcsFile) as $import) {
            if (
                preg_match(
                    '/App\\\\Domain\\\\[^\\\\]+\\\\(?:Actions|Services|Policies)\\\\/',
                    $import['class'],
                ) !== 1
            ) {
                continue;
            }

            $phpcsFile->addError(
                'HTTP Resource から Domain Actions/Services/Policies への依存は禁止。計算済み DTO を受け取ること',
                $import['pointer'],
                'DomainDependency',
            );
        }
    }

    /**
     * 明白な Eloquent query / I/O 静的呼び出しを検査する
     *
     * @param File    $phpcsFile 検査対象ファイル.
     * @param integer $stackPtr  演算子トークン位置.
     * @param string  $method    呼び出しメソッド名.
     */
    private function checkStaticCall(File $phpcsFile, int $stackPtr, string $method): void
    {
        $tokens = $phpcsFile->getTokens();
        $classPtr = $phpcsFile->findPrevious(
            [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT_WHITESPACE],
            $stackPtr - 1,
            null,
            true,
        );
        if ($classPtr === false) {
            return;
        }

        $class = trim($tokens[$classPtr]['content'], '\\');
        $shortClass = str_contains($class, '\\')
            ? substr($class, (int) strrpos($class, '\\') + 1)
            : $class;

        if (in_array($shortClass, self::IO_FACADES, true)) {
            $phpcsFile->addError(
                "HTTP Resource 内で I/O 呼び出し {$shortClass}::{$method}() は禁止",
                $stackPtr,
                'IoCall',
            );

            return;
        }

        if (
            in_array($method, self::ELOQUENT_STATIC_METHODS, true)
            && $this->isModelClassReference($phpcsFile, $class)
        ) {
            $phpcsFile->addError(
                "HTTP Resource 内で Eloquent query {$class}::{$method}() は禁止",
                $stackPtr,
                'EloquentQuery',
            );
        }
    }

    /**
     * App\Models のクラス参照か
     *
     * @param File   $phpcsFile 検査対象ファイル.
     * @param string $class     クラス参照.
     */
    private function isModelClassReference(File $phpcsFile, string $class): bool
    {
        if (str_starts_with(ltrim($class, '\\'), 'App\Models\\')) {
            return true;
        }

        foreach ($this->imports($phpcsFile) as $import) {
            if (str_starts_with($import['class'], 'App\Models\\') && $class === $import['alias']) {
                return true;
            }
        }

        return false;
    }

    /**
     * ファイルのuse importを取得する
     *
     * @param File $phpcsFile 検査対象ファイル.
     * @return list<array{class: string, alias: string, pointer: int}>
     */
    private function imports(File $phpcsFile): array
    {
        $tokens = $phpcsFile->getTokens();
        $count = count($tokens);
        $imports = [];

        for ($ptr = 0; $ptr < $count; $ptr++) {
            if ($tokens[$ptr]['code'] !== T_USE) {
                continue;
            }

            $next = $phpcsFile->findNext(T_WHITESPACE, $ptr + 1, null, true);
            if ($next !== false && $tokens[$next]['code'] === T_OPEN_PARENTHESIS) {
                continue;
            }

            $end = $phpcsFile->findNext(T_SEMICOLON, $ptr + 1);
            if ($end === false) {
                continue;
            }

            $dependency = '';
            for ($part = $ptr + 1; $part < $end; $part++) {
                $dependency .= $tokens[$part]['content'];
            }

            $dependency = preg_replace('/\s+/', ' ', trim($dependency));
            if (! is_string($dependency) || $dependency === '') {
                continue;
            }

            $hasAlias = preg_match('/^(.+)\s+as\s+([A-Za-z_][A-Za-z0-9_]*)$/i', $dependency, $matches) === 1;
            $importedClass = ltrim($hasAlias ? $matches[1] : $dependency, '\\');
            $imports[] = [
                'class' => $importedClass,
                'alias' => $hasAlias
                    ? $matches[2]
                    : substr($importedClass, (int) strrpos($importedClass, '\\') + 1),
                'pointer' => $ptr,
            ];
        }

        return $imports;
    }
}
