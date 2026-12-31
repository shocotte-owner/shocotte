<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Throwable;

/**
 * 既定 DB 接続を SQL ファイルへ書き出す（mysql / mariadb / sqlite）
 *
 * コンテナに mysqldump が無い環境でも動くよう PHP でダンプする
 */
final class DatabaseDumpToFileService
{
    /**
     * @param  string $absoluteOutputFile 出力先の絶対パス
     *
     * @throws RuntimeException 未対応ドライバまたはダンプ失敗時.
     */
    public function dumpToFile(string $absoluteOutputFile): void
    {
        $driver = DB::connection()->getDriverName();

        match ($driver) {
            'sqlite' => $this->dumpSqlite($absoluteOutputFile),
            'mysql', 'mariadb' => $this->dumpMysqlCompatible($absoluteOutputFile),
            default => throw new RuntimeException(
                __('admin.errors.backup_driver_unsupported', ['driver' => $driver]),
            ),
        };
    }

    /**
     * @param  string $absoluteOutputFile 出力先
     */
    private function dumpSqlite(string $absoluteOutputFile): void
    {
        $database = (string) config('database.connections.sqlite.database', '');
        if ($database !== '' && $database !== ':memory:' && is_file($database)) {
            File::copy($database, $absoluteOutputFile);

            return;
        }

        $this->dumpViaSchema($absoluteOutputFile, 'sqlite');
    }

    /**
     * @param  string $absoluteOutputFile 出力先
     */
    private function dumpMysqlCompatible(string $absoluteOutputFile): void
    {
        $this->dumpViaSchema($absoluteOutputFile, 'mysql');
    }

    /**
     * Schema 経由で CREATE + INSERT を書き出す
     *
     * @param string $absoluteOutputFile 出力先の絶対パス
     * @param string $flavor             Sqlite または mysql
     *
     * @throws Throwable ファイル書き込みやスキーマ取得に失敗したとき.
     */
    private function dumpViaSchema(string $absoluteOutputFile, string $flavor): void
    {
        $handle = fopen($absoluteOutputFile, 'wb');
        if ($handle === false) {
            throw new RuntimeException(__('admin.errors.backup_file_open_failed'));
        }

        try {
            fwrite($handle, "-- Shocotte site initialize backup\n");
            fwrite($handle, '-- Generated at '.now()->toIso8601String()."\n\n");

            if ($flavor === 'mysql') {
                fwrite($handle, "SET FOREIGN_KEY_CHECKS=0;\n\n");
            }

            foreach ($this->tableNames() as $table) {
                $this->writeTableDump($handle, $table, $flavor);
            }

            if ($flavor === 'mysql') {
                fwrite($handle, "SET FOREIGN_KEY_CHECKS=1;\n");
            }
        } catch (Throwable $e) {
            fclose($handle);
            @unlink($absoluteOutputFile);
            throw $e instanceof RuntimeException
                ? $e
                : new RuntimeException(__('admin.errors.backup_create_failed', [
                    'detail' => $e->getMessage(),
                ]), 0, $e);
        }

        fclose($handle);
    }

    /**
     * @return list<string>
     */
    private function tableNames(): array
    {
        $tables = Schema::getTableListing();
        $normalized = [];
        foreach ($tables as $name) {
            $table = str_contains($name, '.')
                ? (string) substr($name, strrpos($name, '.') + 1)
                : $name;
            if ($table !== '') {
                $normalized[$table] = $table;
            }
        }
        $list = array_values($normalized);
        sort($list);

        return $list;
    }

    /**
     * @param  resource $handle 書込ハンドル
     * @param  string   $table  テーブル名
     * @param  string   $flavor Sqlite または mysql
     */
    private function writeTableDump($handle, string $table, string $flavor): void
    {
        $quotedTable = $this->quoteIdentifier($table, $flavor);
        fwrite($handle, "DROP TABLE IF EXISTS {$quotedTable};\n");

        $createSql = $this->createTableSql($table, $flavor);
        if ($createSql !== null) {
            fwrite($handle, $createSql.";\n\n");
        }

        DB::table($table)->orderByRaw('1')->chunk(200, function ($rows) use ($handle, $quotedTable): void {
            foreach ($rows as $row) {
                /** @var object $row */
                $values = [];
                foreach ((array) $row as $value) {
                    $values[] = $this->sqlLiteral($value);
                }
                fwrite(
                    $handle,
                    'INSERT INTO '.$quotedTable.' VALUES ('.implode(', ', $values).");\n",
                );
            }
        });

        fwrite($handle, "\n");
    }

    /**
     * @param  string $table  テーブル名
     * @param  string $flavor Sqlite または mysql
     */
    private function createTableSql(string $table, string $flavor): ?string
    {
        if ($flavor === 'sqlite') {
            $row = DB::selectOne(
                'SELECT sql FROM sqlite_master WHERE type = ? AND name = ?',
                ['table', $table],
            );
            if ($row === null || ! isset($row->sql) || ! is_string($row->sql) || $row->sql === '') {
                return null;
            }

            return $row->sql;
        }

        $row = DB::selectOne('SHOW CREATE TABLE '.$this->quoteIdentifier($table, 'mysql'));
        if ($row === null) {
            return null;
        }
        $create = ((array) $row)['Create Table'] ?? null;

        return is_string($create) ? $create : null;
    }

    /**
     * @param  string $name   識別子
     * @param  string $flavor Sqlite または mysql
     */
    private function quoteIdentifier(string $name, string $flavor): string
    {
        return match ($flavor) {
            'sqlite' => '"'.str_replace('"', '""', $name).'"',
            default => '`'.str_replace('`', '``', $name).'`',
        };
    }

    /**
     * @param  mixed $value セル値
     */
    private function sqlLiteral(mixed $value): string
    {
        if ($value === null) {
            return 'NULL';
        }
        if (is_bool($value)) {
            return $value ? '1' : '0';
        }
        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        $string = (string) $value;

        return "'".str_replace(['\\', "'"], ['\\\\', "''"], $string)."'";
    }
}
