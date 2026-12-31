<?php

declare(strict_types=1);

namespace App\Domain\Mail\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

/**
 * メールへ載せる HTML。危険な要素を落としてから出す
 */
final class TransactionalMailHtml
{
    /** @var list<string> */
    private const array ALLOWED = [
        'p',
        'br',
        'strong',
        'em',
        'b',
        'i',
        'u',
        'a',
        'ul',
        'ol',
        'li',
        'h2',
        'h3',
        'blockquote',
    ];

    /** @var list<string> */
    private const array DROP = [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'svg',
        'math',
        'noscript',
        'template',
    ];

    /**
     * 表示してよい HTML だけを残す
     *
     * @param string $html 保存された HTML
     */
    public static function fragment(string $html): string
    {
        if (trim($html) === '') {
            return '';
        }

        $document = new DOMDocument;
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML(
            '<?xml encoding="UTF-8"><div id="mail-html-root">'.$html.'</div>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD,
        );
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $document->getElementById('mail-html-root');
        if (! $root instanceof DOMElement) {
            return '';
        }

        self::clean($root);
        $rendered = '';
        foreach ($root->childNodes as $child) {
            $rendered .= $document->saveHTML($child);
        }

        return $rendered;
    }

    /**
     * プレーンテキスト。タグは残さない
     *
     * @param string $html 保存された HTML
     */
    public static function plain(string $html): string
    {
        $withBreaks = str_replace(
            ['</p>', '<br>', '<br/>', '<br />', '</li>', '</h2>', '</h3>', '</blockquote>'],
            "\n",
            self::fragment($html),
        );

        return self::visibleText($withBreaks);
    }

    /**
     * タグを除いた本文。プレビューの短文にも使う
     *
     * @param string $html HTML
     */
    public static function visibleText(string $html): string
    {
        return trim(html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    /**
     * 子を先に整え、残してよい要素だけ残す
     *
     * @param DOMNode $node 対象ノード
     */
    private static function clean(DOMNode $node): void
    {
        if (! $node instanceof DOMElement) {
            return;
        }

        $children = [];
        foreach ($node->childNodes as $child) {
            $children[] = $child;
        }
        foreach ($children as $child) {
            self::clean($child);
        }

        if ($node->getAttribute('id') === 'mail-html-root') {
            return;
        }

        $tag = strtolower($node->tagName);
        if (in_array($tag, self::DROP, true)) {
            $node->parentNode?->removeChild($node);

            return;
        }
        if (! in_array($tag, self::ALLOWED, true)) {
            self::unwrap($node);

            return;
        }

        self::filterAttributes($node);
    }

    /**
     * 許可しないタグは外し、中身は残す
     *
     * @param DOMElement $node 外す要素
     */
    private static function unwrap(DOMElement $node): void
    {
        $parent = $node->parentNode;
        if ($parent === null) {
            return;
        }
        while ($node->firstChild !== null) {
            $parent->insertBefore($node->firstChild, $node);
        }
        $parent->removeChild($node);
    }

    /**
     * リンク以外の属性を外し、危険な URL を外す
     *
     * @param DOMElement $node 残す要素
     */
    private static function filterAttributes(DOMElement $node): void
    {
        $tag = strtolower($node->tagName);
        $href = $tag === 'a' ? trim($node->getAttribute('href')) : '';
        $target = $tag === 'a' ? $node->getAttribute('target') : '';
        while ($node->attributes->length > 0) {
            $attribute = $node->attributes->item(0);
            if ($attribute === null) {
                break;
            }
            $node->removeAttribute($attribute->nodeName);
        }
        if ($tag !== 'a' || $href === '' || ! self::isSafeHref($href)) {
            return;
        }
        $node->setAttribute('href', $href);
        if (strtolower($target) === '_blank') {
            $node->setAttribute('target', '_blank');
            $node->setAttribute('rel', 'noopener noreferrer');
        }
    }

    /**
     * http、https、mailto、同一サイト内のパスだけ通す
     *
     * @param string $href リンク
     */
    private static function isSafeHref(string $href): bool
    {
        if (preg_match('/[\s\x00]/', $href) === 1 || str_starts_with($href, '//')) {
            return false;
        }
        $scheme = parse_url($href, PHP_URL_SCHEME);
        if (! is_string($scheme) || $scheme === '') {
            return str_starts_with($href, '/') || str_starts_with($href, '#') || ! str_contains($href, ':');
        }

        return in_array(strtolower($scheme), ['http', 'https', 'mailto'], true);
    }
}
