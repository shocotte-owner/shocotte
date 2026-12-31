<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

/** 認証アプリ向け URI を BaconQrCode でローカルの SVG にする */
final class AdminTotpQr
{
    /**
     * 白地に黒モジュールの QR を生成する
     *
     * @param string $payload 符号化する登録 URI
     */
    public function svg(string $payload): string
    {
        $writer = new Writer(new ImageRenderer(new RendererStyle(320, 4), new SvgImageBackEnd));

        return $writer->writeString($payload, 'UTF-8', ErrorCorrectionLevel::M());
    }
}
