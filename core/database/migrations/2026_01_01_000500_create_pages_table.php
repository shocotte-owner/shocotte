<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * 固定ページテーブル（通常 / 記事ハブ / フォームを page_type で区別）
     */
    public function up(): void
    {
        Schema::create('pages', function (Blueprint $table): void {
            $table->id();
            $table->string('title');
            $table->json('eyebrow')->nullable();
            $table->json('lead')->nullable();
            $table->foreignId('hero_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->json('cta_label')->nullable();
            $table->string('cta_href', 2048)->nullable();
            $table->string('slug')->unique();
            $table->longText('body')->nullable();
            $table->string('meta_title', 255)->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->json('form_parts')->nullable();
            $table->string('success_message', 500)->nullable();
            $table->boolean('form_send_confirmation_email')->default(true);
            $table->string('form_confirmation_email_field_key')->nullable();
            $table->text('form_confirmation_email_footer')->nullable();
            // normal … 通常固定ページ / articles … 記事一覧ハブ / form … 公開フォーム
            $table->string('page_type')->default('normal')->index();
            $table->foreignId('filter_category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->foreignId('filter_tag_id')->nullable()->constrained('tags')->nullOnDelete();
            $table->unsignedSmallInteger('articles_per_page')->default(20);
            $table->string('status')->default('draft')->index();
            $table->string('visibility')->default('public')->index();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * ロールバック
     */
    public function down(): void
    {
        Schema::dropIfExists('pages');
    }
};
