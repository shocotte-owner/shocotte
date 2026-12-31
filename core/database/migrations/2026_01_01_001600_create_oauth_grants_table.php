<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * OAuth grant ファミリテーブルを作成
     */
    public function up(): void
    {
        Schema::create('oauth_grants', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->index();
            $table->foreignUuid('client_id');
            $table->text('resource');
            $table->text('scopes')->nullable();
            $table->boolean('revoked')->default(false);
            $table->dateTime('expires_at');
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('oauth_grants');
    }

    /** Passport 用データベース接続名 */
    public function getConnection(): ?string
    {
        return $this->connection ?? config('passport.connection');
    }
};
