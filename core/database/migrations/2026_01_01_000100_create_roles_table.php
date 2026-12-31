<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * ロール参照テーブル
 *
 * 初期 3 ロール（admin / editor / customer）のマスタ。
 * users.role_id の参照先となり、can_access_backend や slug による認可・会員判定に使う
 */
return new class extends Migration
{
    /**
     * ロール参照テーブル作成
     */
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->boolean('can_access_backend')->default(false);
            $table->boolean('is_builtin')->default(false);
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('roles');
    }
};
