<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 会員登録規約の版スナップショット
 */
return new class extends Migration
{
    /**
     * 会員登録規約版テーブル作成
     */
    public function up(): void
    {
        Schema::create('member_registration_legal_versions', function (Blueprint $table): void {
            $table->id();
            $table->timestamp('effective_at');
            $table->longText('privacy_html');
            $table->longText('terms_html');
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('member_registration_legal_versions');
    }
};
