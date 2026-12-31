<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 公開記事一覧の手動表示順
 */
return new class extends Migration
{
    /**
     * 既存記事は未指定のままにし、従来順を維持する
     */
    public function up(): void
    {
        if (Schema::hasTable('articles') && ! Schema::hasColumn('articles', 'sort_order')) {
            Schema::table('articles', function (Blueprint $table): void {
                $table->unsignedInteger('sort_order')->nullable()->after('published_at');
            });
        }
    }

    /**
     * 手動表示順を外す
     */
    public function down(): void
    {
        if (Schema::hasTable('articles') && Schema::hasColumn('articles', 'sort_order')) {
            Schema::table('articles', function (Blueprint $table): void {
                $table->dropColumn('sort_order');
            });
        }
    }
};
