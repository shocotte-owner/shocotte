<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Models\Media;
use Illuminate\Database\Seeder;

/** メディア一覧管理画面一覧の大量データ確認用 dummy（/admin/media） */
final class AdminDummyMediaSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeMedia();

        $uploadedBy = AdminDummySupport::adminUserId();

        for ($i = 1; $i <= AdminDummySupport::MEDIA_COUNT; $i++) {
            $num = AdminDummySupport::pad($i, 3);

            Media::query()->create([
                'disk' => 'public',
                'path' => AdminDummySupport::SLUG_PREFIX.'media-'.$num.'.jpg',
                'original_name' => 'dummy-media-'.$num.'.jpg',
                'mime_type' => 'image/jpeg',
                'size' => 10_000 + $i,
                'uploaded_by' => $uploadedBy,
            ]);
        }
    }
}
