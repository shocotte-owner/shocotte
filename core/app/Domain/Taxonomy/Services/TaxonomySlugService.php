<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use Illuminate\Support\Str;

/**
 * タクソノミ name から slug を生成する
 */
final readonly class TaxonomySlugService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * Wire / 保存済み name から slug 用の文字列を取り出す
     *
     * @param mixed $name 名称 Wire
     */
    public function slugFromName(mixed $name): string
    {
        $map = $this->translatableContent->normalizeForStorage($name);
        $resolved = $this->translatableContent->resolvePrimaryString($map) ?? '';

        return Str::slug($resolved);
    }
}
