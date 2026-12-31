<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\SiteInitialize\Services\DatabaseDumpToFileService;
use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Mockery;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

/**
 * DB バックアップの対応ドライバと SQL 出力を検証する
 */
final class DatabaseDumpToFileServiceTest extends TestCase
{
    private string $outputPath = '';

    /** 一時出力先を用意する */
    protected function setUp(): void
    {
        parent::setUp();

        $this->outputPath = sys_get_temp_dir().'/shocotte-db-dump-'.uniqid('', true).'.sql';
    }

    /** 一時出力を削除する */
    protected function tearDown(): void
    {
        if (is_file($this->outputPath)) {
            unlink($this->outputPath);
        }

        parent::tearDown();
    }

    /**
     * MySQL と MariaDB のテーブル定義と値を復元可能な SQL として書き出す
     *
     * @param string $driver 接続ドライバ
     */
    #[DataProvider('mysqlCompatibleDrivers')]
    public function test_mysql_compatible_dump_contains_schema_values_and_foreign_key_guards(string $driver): void
    {
        Schema::shouldReceive('getTableListing')->once()->andReturn(['backup_probe']);
        $connection = Mockery::mock(Connection::class);
        $connection->shouldReceive('getDriverName')->once()->andReturn($driver);
        DB::shouldReceive('connection')->once()->andReturn($connection);
        DB::shouldReceive('selectOne')->once()->with('SHOW CREATE TABLE `backup_probe`')
            ->andReturn((object) ['Create Table' => 'CREATE TABLE `backup_probe` (`value` TEXT)']);

        $query = Mockery::mock(Builder::class);
        DB::shouldReceive('table')->once()->with('backup_probe')->andReturn($query);
        $query->shouldReceive('orderByRaw')->once()->with('1')->andReturnSelf();
        $query->shouldReceive('chunk')->once()->andReturnUsing(
            static function (int $count, callable $callback): bool {
                self::assertSame(200, $count);
                $callback(collect([(object) ['value' => "O'Reilly"]]));

                return true;
            },
        );

        app(DatabaseDumpToFileService::class)->dumpToFile($this->outputPath);

        $sql = (string) file_get_contents($this->outputPath);
        $this->assertStringContainsString('SET FOREIGN_KEY_CHECKS=0;', $sql);
        $this->assertStringContainsString('DROP TABLE IF EXISTS `backup_probe`;', $sql);
        $this->assertStringContainsString('CREATE TABLE `backup_probe` (`value` TEXT);', $sql);
        $this->assertStringContainsString("INSERT INTO `backup_probe` VALUES ('O''Reilly');", $sql);
        $this->assertStringEndsWith("SET FOREIGN_KEY_CHECKS=1;\n", $sql);
    }

    /**
     * MySQL 互換のバックアップ対象ドライバ
     *
     * @return array<string, array{string}>
     */
    public static function mysqlCompatibleDrivers(): array
    {
        return ['mysql' => ['mysql'], 'mariadb' => ['mariadb']];
    }

    /** 未対応ドライバはファイルを作成せず拒否する */
    public function test_unsupported_driver_is_rejected_before_creating_output(): void
    {
        Schema::shouldReceive('getTableListing')->never();
        $connection = Mockery::mock(Connection::class);
        $connection->shouldReceive('getDriverName')->once()->andReturn('pgsql');
        DB::shouldReceive('connection')->once()->andReturn($connection);

        try {
            app(DatabaseDumpToFileService::class)->dumpToFile($this->outputPath);
            $this->fail('未対応ドライバを受け付けてはいけない');
        } catch (RuntimeException $exception) {
            $this->assertSame(
                __('admin.errors.backup_driver_unsupported', ['driver' => 'pgsql']),
                $exception->getMessage(),
            );
            $this->assertFileDoesNotExist($this->outputPath);
        }
    }
}
