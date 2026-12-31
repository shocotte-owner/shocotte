<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * OAuth アクセストークンテーブルを作成
     */
    public function up(): void
    {
        Schema::create('oauth_access_tokens', function (Blueprint $table): void {
            $table->char('id', 80)->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->foreignUuid('client_id');
            $table->uuid('grant_id')->nullable()->index();
            $table->string('name')->nullable();
            $table->text('scopes')->nullable();
            $table->text('resource')->nullable();
            $table->boolean('revoked');
            $table->timestamps();
            $table->dateTime('expires_at')->nullable();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('oauth_access_tokens');
    }

    /** Passport 用データベース接続名 */
    public function getConnection(): ?string
    {
        return $this->connection ?? config('passport.connection');
    }
};
