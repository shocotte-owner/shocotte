<?php

declare(strict_types=1);

namespace App\Domain\Media\Dto;

/**
 * 管理画面メディア一覧の検索・並び順
 */
final readonly class AdminMediaListCriteria
{
    /**
     * @param  string|null $q    ファイル名検索語
     * @param  string|null $mime MIME プレフィックス絞込
     * @param  string      $sort ソート列
     * @param  string      $dir  ソート方向
     */
    public function __construct(
        public ?string $q,
        public ?string $mime,
        public string $sort = 'created_at',
        public string $dir = 'desc',
    ) {}

    /** フィルタなし（デフォルトソート） */
    public static function empty(): self
    {
        return new self(null, null);
    }
}
