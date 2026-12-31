<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * オプションモジュールのインストール・有効状態
     */
    public function up(): void
    {
        Schema::create('modules', function (Blueprint $table): void {
            $table->string('key')->primary();
            $table->boolean('bundled')->default(false);
            $table->boolean('installed')->default(false);
            $table->boolean('enabled')->default(false);
            $table->string('archive_path')->nullable();
            $table->string('version')->nullable();
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('modules');
    }
};
