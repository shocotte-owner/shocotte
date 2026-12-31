<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * 信頼するリバースプロキシ（config/trustedproxy.php）の契約
 */
final class TrustedProxyTest extends TestCase
{
    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Route::get('/__test/client-ip', static fn (Request $request): array => [
            'ip' => $request->ip(),
            'secure' => $request->isSecure(),
        ]);
    }

    /** 未設定ではプロキシを信頼せず、直前の接続元を訪問者 IP とする */
    public function test_untrusted_proxy_keeps_remote_addr(): void
    {
        config(['trustedproxy.proxies' => null]);

        $this->withServerVariables(['REMOTE_ADDR' => '172.18.0.5'])
            ->withHeaders(['X-Forwarded-For' => '203.0.113.7', 'X-Forwarded-Proto' => 'https'])
            ->getJson('/__test/client-ip')
            ->assertOk()
            ->assertJson(['ip' => '172.18.0.5', 'secure' => false]);
    }

    /** 信頼する範囲からの接続は X-Forwarded-* から訪問者 IP とスキームを復元する */
    public function test_trusted_proxy_restores_client_ip(): void
    {
        config(['trustedproxy.proxies' => '127.0.0.1,172.16.0.0/12']);

        $this->withServerVariables(['REMOTE_ADDR' => '172.18.0.5'])
            ->withHeaders(['X-Forwarded-For' => '203.0.113.7', 'X-Forwarded-Proto' => 'https'])
            ->getJson('/__test/client-ip')
            ->assertOk()
            ->assertJson(['ip' => '203.0.113.7', 'secure' => true]);
    }

    /** 範囲外からの接続が付けた X-Forwarded-For は信頼しない */
    public function test_forwarded_header_from_outside_range_is_ignored(): void
    {
        config(['trustedproxy.proxies' => '172.16.0.0/12']);

        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.9'])
            ->withHeaders(['X-Forwarded-For' => '203.0.113.7'])
            ->getJson('/__test/client-ip')
            ->assertOk()
            ->assertJson(['ip' => '198.51.100.9']);
    }
}
