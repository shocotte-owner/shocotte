<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** 確認済み要求の再検証を防ぐための日時を追加する */
    public function up(): void
    {
        Schema::table('admin_auth_challenges', function (Blueprint $table): void {
            $table->timestamp('verified_at')->nullable();
        });
    }

    /** 追加した確認日時を削除する */
    public function down(): void
    {
        Schema::table('admin_auth_challenges', function (Blueprint $table): void {
            $table->dropColumn('verified_at');
        });
    }
};
