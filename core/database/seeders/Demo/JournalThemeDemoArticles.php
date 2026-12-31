<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

/**
 * journal テーマ向けデモ記事定義（ja+en）
 */
final class JournalThemeDemoArticles
{
    /**
     * @param  array<string, string> $mediaUrls キー → /storage/... URL
     * @return list<array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }>
     */
    public static function definitions(array $mediaUrls = []): array
    {
        return [
            self::helloShocotte(),
            self::typographyForReading(),
            self::editorialHomeLayout(),
            self::interviewCreativeDirector($mediaUrls['interview'] ?? null),
            self::weekendPhotoEssay($mediaUrls['photo-essay'] ?? null),
            self::bookNotesSpring(),
            self::navigationPatterns(),
        ];
    }

    /**
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function helloShocotte(): array
    {
        return [
            'slug' => 'hello-shocotte',
            'title' => [
                'ja' => 'Shocotte へようこそ',
                'en' => 'Welcome to Shocotte',
            ],
            'excerpt' => [
                'ja' => '読み物中心のサイトを、タイポグラフィと余白で整えるための入門ガイド。',
                'en' => 'An introduction to creating a reading-first site through typography and whitespace.',
            ],
            'body' => [
                'ja' => '<p>Shocotte はコンテンツを主役にした CMS です。テーマを切り替えると、同じ記事でもレイアウトや雰囲気が大きく変わります。</p><p><strong>journal</strong> テーマはエディトリアル寄りの見せ方を実証しています。</p>',
                'en' => '<p>Shocotte puts content first. Switching themes changes layout and tone for the same article.</p><p>The <strong>journal</strong> theme demonstrates an editorial look.</p>',
            ],
            'daysAgo' => 0,
            'categoryKeys' => ['essay'],
            'tagKeys' => ['design'],
        ];
    }

    /**
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function typographyForReading(): array
    {
        return [
            'slug' => 'typography-for-reading',
            'title' => [
                'ja' => '読みやすさをつくるタイポグラフィの基本',
                'en' => 'Typography basics for readability',
            ],
            'excerpt' => [
                'ja' => '見出しのサイズ、行間、字間。エディトリアルサイトで最初に整える三つの要素。',
                'en' => 'Headline size, line height, and letter spacing—three essentials for an editorial site.',
            ],
            'body' => [
                'ja' => '<p>長文を読ませるサイトでは、装飾よりも文字のリズムが重要です。見出しは serif、本文は sans の組み合わせが定番です。</p>',
                'en' => '<p>For long-form reading, rhythm matters more than decoration. Serif headlines paired with sans-serif body text are a classic choice.</p>',
            ],
            'daysAgo' => 2,
            'categoryKeys' => ['essay'],
            'tagKeys' => ['design'],
        ];
    }

    /**
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function editorialHomeLayout(): array
    {
        return [
            'slug' => 'editorial-home-layout',
            'title' => [
                'ja' => 'トップページを「雑誌の表紙」にする',
                'en' => 'Make the home page feel like a magazine cover',
            ],
            'excerpt' => [
                'ja' => 'ヒーロー画像よりも大きな見出しとリード文。journal が目指す第一印象の作り方。',
                'en' => 'Large headlines and introductory copy over a hero image create the journal theme’s first impression.',
            ],
            'body' => [
                'ja' => '<p>カードの羅列ではなく、区切り線で記事を並べると一覧のリズムが生まれます。</p>',
                'en' => '<p>Dividers between stories create a stronger reading rhythm than a card grid alone.</p>',
            ],
            'daysAgo' => 5,
            'categoryKeys' => ['essay'],
            'tagKeys' => [],
        ];
    }

    /**
     * @param  string|null $imageSrc 公開画像 URL
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function interviewCreativeDirector(?string $imageSrc): array
    {
        $figureJa = self::figureHtml(
            $imageSrc,
            'デモ担当の作業机。紙の校正紙とノートが並ぶ。',
        );
        $figureEn = self::figureHtml(
            $imageSrc,
            'Demo staff desk with print proofs and notebooks.',
        );

        return [
            'slug' => 'interview-creative-director',
            'title' => [
                'ja' => 'インタビュー：紙の雑誌から Web へ',
                'en' => 'Interview: from print magazines to the Web',
            ],
            'excerpt' => [
                'ja' => '紙の編集経験を持つデモ担当に、デジタルでの「余白」の考え方を聞いた。',
                'en' => 'Editors with print-magazine experience discuss the role of whitespace on screen.',
            ],
            'body' => [
                'ja' => $figureJa.'<p>画面いっぱいに要素を詰め込む必要はありません。むしろ、読者が一息つける余白が信頼感につながります。</p>',
                'en' => $figureEn.'<p>You do not need to fill every pixel. Space to breathe builds trust.</p>',
            ],
            'daysAgo' => 8,
            'categoryKeys' => ['interview'],
            'tagKeys' => [],
        ];
    }

    /**
     * @param  string|null $imageSrc 公開画像 URL
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function weekendPhotoEssay(?string $imageSrc): array
    {
        $figureJa = self::figureHtml(
            $imageSrc,
            '週末の路地。短いキャプションだけで景色が残る。',
        );
        $figureEn = self::figureHtml(
            $imageSrc,
            'A weekend alley. Even a short caption preserves the scene.',
        );

        return [
            'slug' => 'weekend-photo-essay',
            'title' => [
                'ja' => '週末のフォトエッセイ：街の隙間',
                'en' => 'Weekend photo essay: gaps in the city',
            ],
            'excerpt' => [
                'ja' => '短いキャプションと大きな写真で綴る、週末の散歩記。',
                'en' => 'A weekend walk in short captions and large photos.',
            ],
            'body' => [
                'ja' => $figureJa.'<p>写真中心の記事でも、見出しと短いリードがあれば一覧ページで世界観が伝わります。</p>',
                'en' => $figureEn.'<p>A headline and short introduction help even photo-led pieces carry their mood into article listings.</p>',
            ],
            'daysAgo' => 12,
            'categoryKeys' => ['essay'],
            'tagKeys' => ['photo'],
        ];
    }

    /**
     * 記事本文用の figure HTML
     *
     * @param  string|null $imageSrc 公開画像 URL
     * @param  string      $caption  キャプション
     */
    private static function figureHtml(?string $imageSrc, string $caption): string
    {
        if ($imageSrc === null || $imageSrc === '') {
            return '';
        }

        $src = htmlspecialchars($imageSrc, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $cap = htmlspecialchars($caption, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return '<figure class="journal-article-figure"><img src="'.$src.'" alt="" /><figcaption>'.$cap.'</figcaption></figure>';
    }

    /**
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function bookNotesSpring(): array
    {
        return [
            'slug' => 'book-notes-spring',
            'title' => [
                'ja' => '読書ノート：春に読みたい五冊',
                'en' => 'Reading notes: five books for spring',
            ],
            'excerpt' => [
                'ja' => 'エッセイ、ノンフィクション、小説。テーマ別にまとめた春の読書リスト。',
                'en' => 'Essays, nonfiction, and novels—a spring list by theme.',
            ],
            'body' => [
                'ja' => '<p>レビュー記事は抜粋文が特に効きます。一覧ではタイトルと二行の要約だけで選ばせる設計が読みやすいです。</p>',
                'en' => '<p>Reviews lean on excerpts. Lists work best with a title and two lines of summary.</p>',
            ],
            'daysAgo' => 15,
            'categoryKeys' => ['review'],
            'tagKeys' => ['reading'],
        ];
    }

    /**
     * @return array{
     *     slug: string,
     *     title: array<string, string>,
     *     excerpt: array<string, string>,
     *     body: array<string, string>,
     *     daysAgo: int,
     *     categoryKeys: list<string>,
     *     tagKeys: list<string>
     * }
     */
    private static function navigationPatterns(): array
    {
        return [
            'slug' => 'navigation-patterns',
            'title' => [
                'ja' => 'ヘッダーナビの設計メモ',
                'en' => 'Notes on header navigation',
            ],
            'excerpt' => [
                'ja' => '項目が増えたときは横スクロール。カテゴリ別ハブとプルダウンを組み合わせる考え方。',
                'en' => 'When navigation grows, horizontal scrolling can work alongside category hubs and dropdown menus.',
            ],
            'body' => [
                'ja' => '<p>journal テーマはヘッダー内の横スクロールでナビを収めます。各カテゴリの記事一覧ハブへリンクすることで、メニューとコンテンツの対応が明確になります。</p>',
                'en' => '<p>The journal theme keeps its navigation in a horizontal scroller. Links to category hubs maintain a clear connection between the menu and its content.</p>',
            ],
            'daysAgo' => 20,
            'categoryKeys' => ['essay'],
            'tagKeys' => ['design'],
        ];
    }
}
