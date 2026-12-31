<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\MediaUploadPolicy;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Tests\TestCase;

/** MediaUploadPolicy の config / env 解決 */
class MediaUploadPolicyTest extends TestCase
{
    /** limits キーが許可 MIME になる */
    public function test_allowed_mimes_default_to_limits_keys(): void
    {
        Config::set('shocotte.media.allowed_mimes', []);
        Config::set('shocotte.media.limits', [
            'image/jpeg' => 10240,
            'video/mp4' => 512000,
        ]);

        $this->assertSame(['image/jpeg', 'video/mp4'], MediaUploadPolicy::allowedMimes());
    }

    /** allowed_mimes 上書きが優先される */
    public function test_allowed_mimes_override_limits_keys(): void
    {
        Config::set('shocotte.media.allowed_mimes', ['application/pdf']);
        Config::set('shocotte.media.limits', [
            'image/jpeg' => 10240,
            'application/pdf' => 20480,
        ]);

        $this->assertSame(['application/pdf'], MediaUploadPolicy::allowedMimes());
    }

    /** MIME 別上限 KB を返す */
    public function test_max_kb_for_mime(): void
    {
        Config::set('shocotte.media.limits', [
            'video/mp4' => 512000,
        ]);

        $this->assertSame(512000, MediaUploadPolicy::maxKbForMime('video/mp4'));
        $this->assertNull(MediaUploadPolicy::maxKbForMime('text/plain'));
    }

    /** 未許可 MIME はエラー */
    public function test_validate_file_rejects_disallowed_mime(): void
    {
        Config::set('shocotte.media.allowed_mimes', ['image/jpeg']);
        Config::set('shocotte.media.limits', ['image/jpeg' => 10240]);

        $file = UploadedFile::fake()->create('notes.txt', 1, 'text/plain');
        $errors = MediaUploadPolicy::validateFile($file);

        $this->assertNotEmpty($errors);
    }

    /** 許可 MIME でもサイズ超過はエラー */
    public function test_validate_file_rejects_oversized_file(): void
    {
        Config::set('shocotte.media.allowed_mimes', ['image/jpeg']);
        Config::set('shocotte.media.limits', ['image/jpeg' => 10]);

        $file = UploadedFile::fake()->create('big.jpg', 11, 'image/jpeg');
        $errors = MediaUploadPolicy::validateFile($file);

        $this->assertNotEmpty($errors);
    }

    /** wirePayload は許可 MIME の上限だけ返す */
    public function test_wire_payload_filters_limits_to_allowed_mimes(): void
    {
        Config::set('shocotte.media.allowed_mimes', ['video/mp4']);
        Config::set('shocotte.media.limits', [
            'image/jpeg' => 10240,
            'video/mp4' => 512000,
        ]);

        $payload = MediaUploadPolicy::wirePayload();

        $this->assertSame(['video/mp4'], $payload['allowedMimes']);
        $this->assertSame(['video/mp4' => 512000], $payload['maxKbByMime']);
    }
}
