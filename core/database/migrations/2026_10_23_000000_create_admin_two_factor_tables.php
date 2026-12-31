<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * 管理二段階認証の世代・資格情報・リカバリーコード・認証要求
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->unsignedInteger('admin_auth_version')->default(0);
            $table->string('admin_session_auth_context', 64)->nullable();
        });

        Schema::create('admin_two_factor_credentials', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->text('secret');
            $table->timestamp('confirmed_at')->nullable();
            $table->unsignedBigInteger('last_used_step')->nullable();
            $table->timestamps();
        });

        Schema::create('admin_two_factor_recovery_codes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->char('code_hash', 64)->unique();
            $table->timestamp('used_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'used_at']);
        });

        Schema::create('admin_auth_challenges', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 32);
            $table->string('session_id', 255)->nullable();
            $table->unsignedInteger('admin_auth_version')->default(0);
            $table->unsignedInteger('settings_version')->default(0);
            $table->char('credentials_fingerprint', 64)->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->unsignedSmallInteger('failed_attempts')->default(0);
            $table->unsignedSmallInteger('send_count')->default(0);
            $table->timestamp('last_sent_at')->nullable();
            $table->timestamp('consumed_at')->nullable();
            $table->text('pending_secret')->nullable();
            $table->char('code_hmac', 64)->nullable();
            $table->char('hmac_key_id', 16)->nullable();
            $table->char('recovery_code_hash', 64)->nullable();
            $table->timestamps();

            $table->index(['user_id', 'type', 'consumed_at']);
            $table->index('expires_at');
            $table->index('session_id');
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('admin_auth_challenges');
        Schema::dropIfExists('admin_two_factor_recovery_codes');
        Schema::dropIfExists('admin_two_factor_credentials');
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['admin_auth_version', 'admin_session_auth_context']);
        });
    }
};
