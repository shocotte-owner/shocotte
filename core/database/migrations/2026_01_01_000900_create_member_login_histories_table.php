<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 会員のログイン成功履歴
 */
return new class extends Migration
{
    /**
     * 会員ログイン履歴テーブル作成
     */
    public function up(): void
    {
        Schema::create('member_login_histories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('logged_in_at');
            $table->string('client_summary', 255);
            $table->string('connection_summary', 255);
            $table->index(['user_id', 'logged_in_at']);
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('member_login_histories');
    }
};
