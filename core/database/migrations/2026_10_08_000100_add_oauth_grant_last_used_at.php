<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * MCP grant の最終利用時刻（無操作期限の判定）
 */
return new class extends Migration
{
    /**
     * 既存 grant は null のまま。判定時は作成時刻を最終利用とみなす
     */
    public function up(): void
    {
        if (Schema::hasTable('oauth_grants') && ! Schema::hasColumn('oauth_grants', 'last_used_at')) {
            Schema::table('oauth_grants', function (Blueprint $table): void {
                $table->dateTime('last_used_at')->nullable()->after('expires_at');
            });
        }
    }

    /**
     * 最終利用時刻を外す
     */
    public function down(): void
    {
        if (Schema::hasTable('oauth_grants') && Schema::hasColumn('oauth_grants', 'last_used_at')) {
            Schema::table('oauth_grants', function (Blueprint $table): void {
                $table->dropColumn('last_used_at');
            });
        }
    }

    /** Passport 用データベース接続名 */
    public function getConnection(): ?string
    {
        return $this->connection ?? config('passport.connection');
    }
};
