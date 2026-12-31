<?php

declare(strict_types=1);

namespace Tests\Support;

use Illuminate\Support\Facades\Storage;

/** テスト用の公開辞書で簡体字・繁体字を含む6言語を有効にする */
trait EnablesSixPublicLocales
{
    /**
     * 公開言語の検出先をテスト用ディスクに切り替える
     *
     * @return list<string> 有効にした言語コード
     */
    private function enableSixPublicLocales(): array
    {
        $locales = ['ja', 'en', 'de', 'fr', 'zh-hans', 'zh-hant'];
        $languages = Storage::fake('public-locales');
        foreach ($locales as $locale) {
            $languages->put($locale.'/public.php', '<?php return [];');
        }
        app()->useLangPath($languages->path(''));
        $this->enablePublicI18n(['public_locales' => implode(',', $locales)]);

        return $locales;
    }
}
