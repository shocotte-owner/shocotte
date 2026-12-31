<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Models\Article;
use App\Models\Page;
use PHPUnit\Framework\TestCase;

/**
 * Model 起点の Wire 入力キー定義
 */
class ApiWireInputKeysTest extends TestCase
{
    /** Page は fillable に updated_at（楽観ロック）を足した Wire 入力キー */
    public function test_page_api_wire_input_keys_include_updated_at(): void
    {
        $this->assertSame(
            [
                ...(new Page)->getFillable(),
                'updated_at',
            ],
            Page::apiWireInputKeys(),
        );
    }

    /** Article は author_id を除き pivot 用 ID 配列と updated_at を含む */
    public function test_article_api_wire_input_keys(): void
    {
        $this->assertSame(
            [
                'title',
                'slug',
                'body',
                'excerpt',
                'meta_title',
                'meta_description',
                'status',
                'visibility',
                'published_at',
                'category_ids',
                'tag_ids',
                'updated_at',
            ],
            Article::apiWireInputKeys(),
        );
    }
}
