<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 全言語の値を 1 つの JSON で保存する列を、言語の数と文章の長さに左右されない型にする
 */
return new class extends Migration
{
    /** 題名・メタ情報・抜粋・名前を text、フォーム確認メールのフッターを mediumText にする */
    public function up(): void
    {
        Schema::table('pages', function (Blueprint $table): void {
            $table->text('title')->change();
            $table->text('meta_title')->nullable()->change();
            $table->text('meta_description')->nullable()->change();
            $table->text('success_message')->nullable()->change();
            $table->mediumText('form_confirmation_email_footer')->nullable()->change();
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->text('title')->change();
            $table->text('excerpt')->nullable()->change();
            $table->text('meta_title')->nullable()->change();
            $table->text('meta_description')->nullable()->change();
        });

        foreach (['categories', 'tags'] as $taxonomy) {
            Schema::table($taxonomy, function (Blueprint $table): void {
                $table->text('name')->change();
            });
        }
    }

    /** 変更前の長さに戻す（入りきらない値があれば失敗する） */
    public function down(): void
    {
        Schema::table('pages', function (Blueprint $table): void {
            $table->string('title')->change();
            $table->string('meta_title', 255)->nullable()->change();
            $table->string('meta_description', 500)->nullable()->change();
            $table->string('success_message', 500)->nullable()->change();
            $table->text('form_confirmation_email_footer')->nullable()->change();
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->string('title')->change();
            $table->string('excerpt', 500)->nullable()->change();
            $table->string('meta_title', 255)->nullable()->change();
            $table->string('meta_description', 500)->nullable()->change();
        });

        foreach (['categories', 'tags'] as $taxonomy) {
            Schema::table($taxonomy, function (Blueprint $table): void {
                $table->string('name')->change();
            });
        }
    }
};
