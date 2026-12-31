<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ApiCase;
use Illuminate\Pagination\LengthAwarePaginator;
use stdClass;
use Tests\TestCase;

/**
 * ApiCase キー変換
 */
class ApiCaseTest extends TestCase
{
    /** snake 配列を camel に変換する */
    public function test_to_camel_keys(): void
    {
        $this->assertSame(
            [
                'publishedAt' => '2026-01-01',
                'canAccessBackend' => true,
                'nested' => ['formSlug' => 'contact'],
            ],
            ApiCase::toCamelKeys([
                'published_at' => '2026-01-01',
                'can_access_backend' => true,
                'nested' => ['form_slug' => 'contact'],
            ]),
        );
    }

    /** 翻訳マップは言語コードの区切りと大文字小文字を保ったまま往復する */
    public function test_locale_map_round_trip_preserves_language_tags(): void
    {
        $translations = [
            'ja' => '案内',
            'zh-hans' => '简体中文',
            'zh-hant' => '繁體中文',
            'pt-BR' => 'Português',
            'sr-Latn-RS' => 'Srpski',
        ];
        $attributes = ['digital_access_html' => $translations];

        $wire = ApiCase::toCamelKeys($attributes);

        $this->assertSame(['digitalAccessHtml' => $translations], $wire);
        $this->assertSame($attributes, ApiCase::mapModelInput($wire, ['digital_access_html']));
    }

    /** ページャを含む応答の再帰変換でも言語コードを維持する */
    public function test_encode_preserves_locale_keys_in_paginated_items(): void
    {
        $labels = ['zh-hans' => '优惠', 'zh-hant' => '優惠'];
        $page = new LengthAwarePaginator([['discount_label' => $labels]], 1, 10, 1);

        $wire = ApiCase::encode(['product_list' => $page]);

        $this->assertSame(1, $wire['productList']['currentPage']);
        $this->assertSame([['discountLabel' => $labels]], $wire['productList']['data']);
    }

    /** Wire camel からモデル属性 snake だけを抽出する */
    public function test_map_model_input(): void
    {
        $this->assertSame(
            [
                'published_at' => '2026-01-01',
                'category_ids' => [1, 2],
            ],
            ApiCase::mapModelInput(
                [
                    'publishedAt' => '2026-01-01',
                    'categoryIds' => [1, 2],
                    'payload' => ['fullName' => 'Ada'],
                ],
                ['published_at', 'category_ids'],
            ),
        );
    }

    /** Wire snake は受け付けない（camel のみ） */
    public function test_map_model_input_ignores_snake_wire_keys(): void
    {
        $this->assertSame(
            [],
            ApiCase::mapModelInput(
                [
                    'published_at' => '2026-01-01',
                    'category_ids' => [1, 2],
                ],
                ['published_at', 'category_ids'],
            ),
        );
    }

    /** ネスト blob は mapModelInput で触らない */
    public function test_map_model_input_leaves_nested_blob_untouched(): void
    {
        $wire = ['payload' => ['fullName' => 'Ada', 'emailAddress' => 'a@example.com']];

        $this->assertSame([], ApiCase::mapModelInput($wire, ['title']));
        $this->assertSame($wire, ApiCase::mapModelInput($wire, ['payload']));
    }

    /** 設定マップの camel キーを Setting.key（snake）に正規化する */
    public function test_map_setting_keys(): void
    {
        $this->assertSame(
            [
                'active_theme' => 'journal',
                'site_name' => 'Shocotte',
            ],
            ApiCase::mapSettingKeys(
                ['activeTheme' => 'journal', 'siteName' => 'Shocotte'],
                ['active_theme', 'site_name', 'site_description'],
            ),
        );
    }

    /** snake と未登録キーは写さない */
    public function test_map_setting_keys_ignores_snake_and_unknown_keys(): void
    {
        $this->assertSame(
            [],
            ApiCase::mapSettingKeys(
                ['site_name' => 'Shocotte', 'custom_plugin_flag' => '1'],
                ['active_theme', 'site_name'],
            ),
        );
    }

    /** 登録済み camel 以外の Wire キーを列挙する */
    public function test_unknown_setting_wire_keys(): void
    {
        $this->assertSame(
            ['site_name', 'customPluginFlag'],
            ApiCase::unknownSettingWireKeys(
                ['siteName' => 'Shocotte', 'site_name' => 'Nope', 'customPluginFlag' => '1'],
                ['site_name'],
            ),
        );
    }

    /** ページャ本体を変更せず既存 pagination 契約を camelCase 化する */
    public function test_paginator_to_array_is_non_destructive_and_preserves_wire_contract(): void
    {
        $first = new stdClass;
        $first->article_id = 10;
        $second = new stdClass;
        $second->article_id = 11;
        $paginator = new LengthAwarePaginator(
            collect([$first, $second]),
            20,
            2,
            3,
            ['path' => '/api/articles'],
        );
        $itemsBefore = $paginator->getCollection()->all();
        $arrayBefore = $paginator->toArray();
        $expectedPaginator = clone $paginator;
        $expectedPaginator->onEachSide(1);

        $payload = ApiCase::paginatorToArray($paginator);

        $this->assertSame($itemsBefore, $paginator->getCollection()->all());
        $this->assertSame($arrayBefore, $paginator->toArray());
        $this->assertSame(
            ApiCase::toCamelKeys($expectedPaginator->toArray()),
            $payload,
        );
        $this->assertSame(3, $payload['currentPage']);
        $this->assertSame(10, $payload['lastPage']);
        $this->assertArrayHasKey('firstPageUrl', $payload);
        $this->assertArrayHasKey('lastPageUrl', $payload);
        $this->assertArrayHasKey('nextPageUrl', $payload);
        $this->assertArrayHasKey('prevPageUrl', $payload);
        $this->assertArrayNotHasKey('current_page', $payload);
    }
}
