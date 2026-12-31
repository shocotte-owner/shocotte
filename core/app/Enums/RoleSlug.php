<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * CMS 基本共通の初期ロール
 *
 * standard ではこの 3 種が固定（追加不可）。authority ではこれを初期値として
 * カスタムロールを追加できる
 */
enum RoleSlug: string
{
    /** 管理者。すべての操作が可能 */
    case Admin = 'admin';

    /** 編集者。記事周辺のみ。一般設定・ユーザー・コアには触れない */
    case Editor = 'editor';

    /** 会員（一般ユーザ）。管理操作は不可の訪問者 */
    case Customer = 'customer';

    /**
     * このロールが管理画面（バックエンド）に入れるか
     */
    public function canAccessBackend(): bool
    {
        return match ($this) {
            self::Admin, self::Editor => true,
            self::Customer => false,
        };
    }

    /**
     * 人間向けの表示名（日本語）
     */
    public function label(): string
    {
        return match ($this) {
            self::Admin => (string) __('admin.ui.roles.admin'),
            self::Editor => (string) __('admin.ui.roles.editor'),
            self::Customer => (string) __('admin.ui.roles.customer'),
        };
    }
}
