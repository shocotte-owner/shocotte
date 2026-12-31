<?php

declare(strict_types=1);

/**
 * EC モジュール設定
 *
 * シークレットは .env のみ。管理画面には出さない。
 * 送付先の国一覧は ec-shipping-countries.json。設置時にこの JSON を編集する
 * 値は言語ごとの国名。ja と en を書く
 */
$shippingCountryOptions = ['JP' => ['ja' => '日本', 'en' => 'Japan']];
$shippingCountryOptionsPath = __DIR__.'/ec-shipping-countries.json';
if (is_file($shippingCountryOptionsPath)) {
    $decodedShippingCountryOptions = json_decode(
        (string) file_get_contents($shippingCountryOptionsPath),
        true,
    );
    if (is_array($decodedShippingCountryOptions)) {
        $shippingCountryOptions = $decodedShippingCountryOptions;
    }
}

return [
    /*
    | 日本国内での運用専用設定
    | 日本郵便「郵便番号・デジタルアドレス for Biz」
    | https://lp-api.da.pf.japanpost.jp/
    |
    | 本番もテスト用 stub も呼び出すのは v2（/api/v2/j/token と /api/v2/searchcode）
    | 本番: https://api.da.pf.japanpost.jp
    | テスト用 stub: https://stub-qz73x.da.pf.japanpost.jp
    |   （テスト用 API 認証情報のホスト名・client_id / secret_key と揃える）
    |
    | テスト用 stub で searchcode が返す郵便番号は次のサンプルに限る（任意の実在番号は 404）。
    | 通常郵便番号 5 種: 1020072 / 1020082 / 1010032 / 1010047 / 1000004
    | 事業所個別 3 種: 1008119 / 1008929 / 1008792
    */
    /*
    | 送付先の国一覧。管理画面では編集しない
    | キーは国コード、値は ja と en の国名。変更先は ec-shipping-countries.json
    | config:cache のあとにファイルを変えた場合は config:clear が必要
    */
    'shipping_country_options' => $shippingCountryOptions,

    /*
    | 円未満の端数。未設定と不正値は floor
    | floor=切り捨て / round=四捨五入 / ceil=切り上げ
    | 割引額と消費税は別々に変える。割引を価格から引く処理は別区分
    */
    'money_rounding' => [
        'tax' => (string) env('SHOCOTTE_EC_TAX_ROUNDING', 'floor'),
        'discount' => (string) env('SHOCOTTE_EC_DISCOUNT_ROUNDING', 'floor'),
    ],

    'japan_post' => [
        'base_url' => rtrim((string) env(
            'SHOCOTTE_EC_JAPANPOST_BASE_URL',
            'https://api.da.pf.japanpost.jp',
        ), '/'),
        'client_id' => (string) env('SHOCOTTE_EC_JAPANPOST_CLIENT_ID', ''),
        'secret_key' => (string) env('SHOCOTTE_EC_JAPANPOST_SECRET_KEY', ''),
        'forwarded_for' => trim((string) env('SHOCOTTE_EC_JAPANPOST_FORWARDED_FOR', '')),
        'timeout_seconds' => (int) env('SHOCOTTE_EC_JAPANPOST_TIMEOUT', 10),
        'search_limit' => 20,
    ],
];
