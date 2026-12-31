<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminTotpQr;
use DOMDocument;
use DOMXPath;
use Tests\TestCase;

/** QR は外部への参照や秘密鍵の平文を含まない SVG として返す */
final class AdminTotpQrTest extends TestCase
{
    /** 長い登録 URI もローカルの図形だけで描画する */
    public function test_svg_contains_only_local_graphics_for_long_provisioning_uris(): void
    {
        $secret = 'JBSWY3DPEHPK3PXP';
        $payload = 'otpauth://totp/'.str_repeat('long-account-', 40).'?secret='.$secret.'&issuer=CMS';
        $svg = (new AdminTotpQr)->svg($payload);
        $document = new DOMDocument;
        self::assertTrue($document->loadXML($svg, LIBXML_NONET));
        self::assertSame('svg', $document->documentElement?->localName);
        self::assertSame('http://www.w3.org/2000/svg', $document->documentElement?->namespaceURI);
        self::assertStringNotContainsString($secret, $svg);
        self::assertStringNotContainsString($payload, $svg);
        $xpath = new DOMXPath($document);
        self::assertSame(0, $xpath->query('//*[local-name()="script" or local-name()="image" or local-name()="foreignObject"]')?->length);
        self::assertSame(0, $xpath->query('//@href | //@*[local-name()="href"]')?->length);
        self::assertGreaterThan(0, $xpath->query('//*[local-name()="path"]')?->length);
    }
}
