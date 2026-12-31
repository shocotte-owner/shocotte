<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * テーマ slug ごとの TOP レイアウト退避テーブルを作る
     */
    public function up(): void
    {
        Schema::create('theme_top_layout_archives', function (Blueprint $table): void {
            $table->id();
            $table->string('theme_slug', 64)->unique();
            $table->json('payload');
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('theme_top_layout_archives');
    }
};
