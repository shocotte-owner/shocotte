<?php

declare(strict_types=1);

namespace Shocotte\Sniffs\App;

use PHP_CodeSniffer\Files\File;
use PHP_CodeSniffer\Sniffs\Sniff;

/**
 * app配下でのService Locator利用を禁止する
 */
final class NoServiceLocatorSniff implements Sniff
{
    /**
     * @return array<int, int|string>
     */
    public function register(): array
    {
        return [T_STRING, T_DOUBLE_COLON, T_OBJECT_OPERATOR];
    }

    /**
     * @param File    $phpcsFile 検査対象ファイル.
     * @param integer $stackPtr  トークン位置.
     */
    public function process(File $phpcsFile, $stackPtr): void
    {
        $path = str_replace('\\', '/', $phpcsFile->getFilename());
        if (! str_contains($path, '/app/')) {
            return;
        }

        $tokens = $phpcsFile->getTokens();
        if ($tokens[$stackPtr]['code'] === T_STRING) {
            $this->checkHelperCall($phpcsFile, $stackPtr);

            return;
        }

        if ($tokens[$stackPtr]['code'] === T_DOUBLE_COLON) {
            $this->checkStaticContainerCall($phpcsFile, $stackPtr);

            return;
        }

        $this->checkObjectContainerCall($phpcsFile, $stackPtr);
    }

    /**
     * 引数付きapp()/resolve()を検査する
     */
    private function checkHelperCall(File $phpcsFile, int $stackPtr): void
    {
        $tokens = $phpcsFile->getTokens();
        if (! in_array(strtolower($tokens[$stackPtr]['content']), ['app', 'resolve'], true)) {
            return;
        }

        $previous = $phpcsFile->findPrevious(T_WHITESPACE, $stackPtr - 1, null, true);
        if (
            $previous !== false
            && in_array($tokens[$previous]['code'], [T_FUNCTION, T_OBJECT_OPERATOR, T_DOUBLE_COLON], true)
        ) {
            return;
        }

        $open = $phpcsFile->findNext(T_WHITESPACE, $stackPtr + 1, null, true);
        if ($open === false || $tokens[$open]['code'] !== T_OPEN_PARENTHESIS) {
            return;
        }

        $close = $tokens[$open]['parenthesis_closer'] ?? null;
        if (! is_int($close)) {
            return;
        }

        $argument = $phpcsFile->findNext(
            [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT_WHITESPACE],
            $open + 1,
            $close,
            true,
        );
        if ($argument !== false) {
            $this->addError($phpcsFile, $stackPtr, $tokens[$stackPtr]['content'].'()');
        }
    }

    /**
     * App/Container/Applicationの静的依存解決を検査する
     */
    private function checkStaticContainerCall(File $phpcsFile, int $stackPtr): void
    {
        $tokens = $phpcsFile->getTokens();
        $classPtr = $phpcsFile->findPrevious(T_STRING, $stackPtr - 1);
        $methodPtr = $phpcsFile->findNext(T_STRING, $stackPtr + 1);
        if ($classPtr === false || $methodPtr === false) {
            return;
        }

        $class = $tokens[$classPtr]['content'];
        $method = $tokens[$methodPtr]['content'];
        if (
            ! in_array($class, ['App', 'Application', 'Container'], true)
            || ! in_array($method, ['get', 'make', 'resolve'], true)
        ) {
            return;
        }

        $this->addError($phpcsFile, $stackPtr, $class.'::'.$method.'()');
    }

    /**
     * Application/Containerを保持する変数・プロパティの依存解決を検査する
     */
    private function checkObjectContainerCall(File $phpcsFile, int $stackPtr): void
    {
        $tokens = $phpcsFile->getTokens();
        $methodPtr = $phpcsFile->findNext(T_STRING, $stackPtr + 1);
        if ($methodPtr === false || ! in_array($tokens[$methodPtr]['content'], ['get', 'make', 'resolve'], true)) {
            return;
        }

        $ownerPtr = $phpcsFile->findPrevious(T_WHITESPACE, $stackPtr - 1, null, true);
        if ($ownerPtr === false) {
            return;
        }

        $owner = strtolower(ltrim($tokens[$ownerPtr]['content'], '$'));
        if (! in_array($owner, ['app', 'application', 'container'], true)) {
            return;
        }

        $this->addError($phpcsFile, $stackPtr, $tokens[$ownerPtr]['content'].'->'.$tokens[$methodPtr]['content'].'()');
    }

    /**
     * 禁止呼び出しを報告する
     */
    private function addError(File $phpcsFile, int $stackPtr, string $call): void
    {
        $phpcsFile->addError(
            "app配下で{$call}による依存解決は禁止。コンストラクタまたはメソッドDIで依存を明示すること",
            $stackPtr,
            'ServiceLocator',
        );
    }
}
