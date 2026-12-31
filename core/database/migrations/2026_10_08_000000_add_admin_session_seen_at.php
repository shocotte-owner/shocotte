<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 管理ログインの最終アクセス時刻（reject_new の寿命判定）
 */
return new class extends Migration
{
    /**
     * 既存行は null のまま。印だけ残っていても寿命内のアクセスが無ければ新しいログインを通す
     */
    public function up(): void
    {
        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'admin_session_seen_at')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->timestamp('admin_session_seen_at')->nullable()->after('admin_session_key');
            });
        }
    }

    /**
     * 最終アクセス時刻を外す
     */
    public function down(): void
    {
        if (Schema::hasTable('users') && Schema::hasColumn('users', 'admin_session_seen_at')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropColumn('admin_session_seen_at');
            });
        }
    }
};
