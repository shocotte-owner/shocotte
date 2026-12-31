<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * 登録メール本人確認の宛先を要求へ固定する
     */
    public function up(): void
    {
        Schema::table('admin_auth_challenges', function (Blueprint $table): void {
            $table->char('destination_hash', 64)->nullable()->after('credentials_fingerprint');
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::table('admin_auth_challenges', function (Blueprint $table): void {
            $table->dropColumn('destination_hash');
        });
    }
};
