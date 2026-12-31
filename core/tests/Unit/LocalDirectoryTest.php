<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\LocalDirectory;
use PHPUnit\Framework\Attributes\Test;
use RuntimeException;
use Tests\TestCase;

/** LocalDirectory の単体テスト */
final class LocalDirectoryTest extends TestCase
{
    /** ネストしたファイルを含むディレクトリを再帰削除する */
    #[Test]
    public function test_remove_recursively_deletes_nested_files_and_directory(): void
    {
        $root = sys_get_temp_dir().'/shocotte-local-dir-'.uniqid('', true);
        $nested = $root.DIRECTORY_SEPARATOR.'nested';
        mkdir($root, 0o755, true);
        mkdir($nested, 0o755, true);
        file_put_contents($root.DIRECTORY_SEPARATOR.'a.txt', 'a');
        file_put_contents($nested.DIRECTORY_SEPARATOR.'b.txt', 'b');

        LocalDirectory::removeRecursively($root);

        $this->assertDirectoryDoesNotExist($root);
    }

    /** 存在しないパスは no-op */
    #[Test]
    public function test_remove_recursively_is_no_op_when_path_is_missing(): void
    {
        $missing = sys_get_temp_dir().'/shocotte-local-dir-missing-'.uniqid('', true);

        LocalDirectory::removeRecursively($missing);

        $this->assertDirectoryDoesNotExist($missing);
    }

    /** 除外は直下に適用し、ネストした同名のソースと隠し設定は独立してコピーする */
    public function test_copy_except_preserves_nested_sources_and_hidden_files(): void
    {
        $root = sys_get_temp_dir().'/shocotte-local-copy-'.uniqid('', true);
        mkdir($root.'/source/.next', 0700, true);
        mkdir($root.'/source/src/build', 0700, true);
        file_put_contents($root.'/source/.env.local', 'secret');
        file_put_contents($root.'/source/.next/BUILD_ID', 'live');
        file_put_contents($root.'/source/src/build/source.ts', 'original');
        chmod($root.'/source/src/build/source.ts', 0750);

        try {
            LocalDirectory::copyExcept($root.'/source', $root.'/copy', ['.next']);
            self::assertDirectoryDoesNotExist($root.'/copy/.next');
            self::assertSame('secret', file_get_contents($root.'/copy/.env.local'));
            self::assertSame(0750, fileperms($root.'/copy/src/build/source.ts') & 0777);
            file_put_contents($root.'/copy/src/build/source.ts', 'changed');
            self::assertSame('original', file_get_contents($root.'/source/src/build/source.ts'));
        } finally {
            LocalDirectory::removeRecursively($root);
        }
    }

    /** コピーに元ディレクトリを指すリンクを残さない */
    public function test_copy_except_rejects_directory_links(): void
    {
        $root = sys_get_temp_dir().'/shocotte-local-copy-'.uniqid('', true);
        mkdir($root.'/source', 0700, true);
        mkdir($root.'/external', 0700);
        symlink($root.'/external', $root.'/source/linked');

        try {
            $this->expectException(RuntimeException::class);
            LocalDirectory::copyExcept($root.'/source', $root.'/copy', []);
        } finally {
            LocalDirectory::removeRecursively($root);
        }
    }
}
