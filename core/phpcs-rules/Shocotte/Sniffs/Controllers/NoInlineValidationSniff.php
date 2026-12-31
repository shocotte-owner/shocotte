<?php

declare(strict_types=1);

namespace Shocotte\Sniffs\Controllers;

use PHP_CodeSniffer\Files\File;
use PHP_CodeSniffer\Sniffs\Sniff;

/**
 * Controller 内でのインライン validate 呼び出しを禁止する
 *
 * バリデーションは App\Http\Requests\*（FormRequest）に集約する規約を
 * 機械的に強制する。`$request->validate(...)` と `Validator::make(...)` の両方を検知する
 */
class NoInlineValidationSniff implements Sniff
{
    /**
     * @return array<int, int|string>
     */
    public function register(): array
    {
        return [T_OBJECT_OPERATOR, T_DOUBLE_COLON];
    }

    /**
     * @param  File    $phpcsFile 検査対象ファイル.
     * @param  integer $stackPtr  演算子トークンの位置.
     */
    public function process(File $phpcsFile, $stackPtr): void
    {
        $path = str_replace('\\', '/', $phpcsFile->getFilename());

        if (! str_contains($path, '/Http/Controllers/')) {
            return;
        }

        $tokens = $phpcsFile->getTokens();
        $methodPtr = $phpcsFile->findNext(T_STRING, $stackPtr, $stackPtr + 2);

        if ($methodPtr === false) {
            return;
        }

        $methodName = $tokens[$methodPtr]['content'];
        $isInlineValidateCall = $tokens[$stackPtr]['code'] === T_OBJECT_OPERATOR && $methodName === 'validate';
        $isValidatorMakeCall = $tokens[$stackPtr]['code'] === T_DOUBLE_COLON
            && $methodName === 'make'
            && $this->classBeforeOperatorIs($phpcsFile, $stackPtr, 'Validator');

        if (! $isInlineValidateCall && ! $isValidatorMakeCall) {
            return;
        }

        $phpcsFile->addError(
            'Controller でのインラインバリデーションは禁止。App\Http\Requests\* の FormRequest に validate() を委ねること',
            $stackPtr,
            'InlineValidate'
        );
    }

    /**
     * 演算子の直前トークンが指定クラス名かどうかを調べる
     *
     * @param  File    $phpcsFile 検査対象ファイル.
     * @param  integer $stackPtr  演算子トークンの位置.
     * @param  string  $className 期待するクラス名.
     */
    private function classBeforeOperatorIs(File $phpcsFile, int $stackPtr, string $className): bool
    {
        $tokens = $phpcsFile->getTokens();
        $classPtr = $phpcsFile->findPrevious(T_STRING, $stackPtr - 1);

        return $classPtr !== false && $tokens[$classPtr]['content'] === $className;
    }
}
