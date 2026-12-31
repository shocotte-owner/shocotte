<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Enums\Visibility;

/**
 * 公開メディア配信に載せる path の公開範囲をモジュール等から足す
 */
interface PublishedMediaVisibilityContributor
{
    /**
     * path が公開面で参照されているときの Visibility 一覧（無ければ空）
     *
     * @param  string $path ストレージ相対 path（例: media/foo.jpg）
     * @return list<Visibility>
     */
    public function visibilitiesForPath(string $path): array;
}
