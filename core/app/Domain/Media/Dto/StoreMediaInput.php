<?php

declare(strict_types=1);

namespace App\Domain\Media\Dto;

/**
 * メディアアップロード入力（Request / UploadedFile 非依存）
 */
final readonly class StoreMediaInput
{
    /**
     * @param  string       $localPath        一時ファイルの絶対パス
     * @param  string       $originalName     元ファイル名
     * @param  string|null  $mimeType         MIME タイプ
     * @param  integer      $size             バイトサイズ
     * @param  integer      $actorId          アップロード者ID
     * @param  string|null  $duplicateAction  Overwrite or saveAsNew when resubmitting
     * @param  integer|null $overwriteMediaId Target media ID when overwriting
     */
    public function __construct(
        public string $localPath,
        public string $originalName,
        public ?string $mimeType,
        public int $size,
        public int $actorId,
        public ?string $duplicateAction = null,
        public ?int $overwriteMediaId = null,
    ) {}
}
