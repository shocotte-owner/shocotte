<?php

declare(strict_types=1);

namespace App\Support;

/**
 * 記事・固定ページ HTML／配列の上限（管理 API・MCP 共通）
 */
final class ContentHtmlLimits
{
    /** body／HTML（各 locale 文字列）の最大バイト数 */
    public const int BODY_MAX = 500_000;

    /** category_ids の最大件数 */
    public const int CATEGORY_IDS_MAX = 100;

    /** tag_ids の最大件数 */
    public const int TAG_IDS_MAX = 100;

    /** form_parts の最大件数 */
    public const int FORM_PARTS_MAX = 50;
}
