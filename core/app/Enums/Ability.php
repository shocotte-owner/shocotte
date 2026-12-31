<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * 認可の最小単位（ability）
 *
 * ルート・API はこの ability だけを見て authorize する。ability からロールへの
 * マッピングは AuthorizationGate 実装（FixedRoleGate / RbacGate）が担う。
 *
 * 親（領域・nav 入口）とサブ（親の下の操作単位）がある。サブは親が付与されている
 * ときだけ有効（解釈は Gate 側）
 */
enum Ability: string
{
    // コンテンツ（記事周辺。編集者が扱える範囲）— 親
    case ArticlesManage = 'articles.manage';
    case PagesManage = 'pages.manage';
    case TopManage = 'top.manage';
    case MediaManage = 'media.manage';
    case TaxonomyManage = 'taxonomy.manage';

    // 運用・コア（管理者のみ）— 親
    case UsersManage = 'users.manage';
    case SettingsManage = 'settings.manage';
    case AuditView = 'audit.view';
    case InboxView = 'inbox.view';

    // users.manage 配下のサブ（第一弾）
    case UsersCreate = 'users.create';
    case UsersUpdate = 'users.update';
    case UsersDelete = 'users.delete';

    /**
     * サブなら親 Ability。親自身なら null
     */
    public function parent(): ?self
    {
        return match ($this) {
            self::UsersCreate, self::UsersUpdate, self::UsersDelete => self::UsersManage,
            default => null,
        };
    }

    /**
     * 親の slug（親が無ければ null）
     */
    public function parentSlug(): ?string
    {
        $parent = $this->parent();

        return $parent instanceof self ? $parent->value : null;
    }

    /**
     * サブ Ability か（親が定義されている）
     */
    public function isSub(): bool
    {
        return $this->parent() !== null;
    }

    /**
     * 親 Ability か（サブではない）
     */
    public function isParent(): bool
    {
        return $this->parent() === null;
    }

    /**
     * 指定親の直下サブ一覧
     *
     * @param  self $parent 親 Ability
     * @return list<self>
     */
    public static function childrenOf(self $parent): array
    {
        $children = [];
        foreach (self::cases() as $ability) {
            if ($ability->parent() === $parent) {
                $children[] = $ability;
            }
        }

        return $children;
    }

    /**
     * 親 Ability のみ
     *
     * @return list<self>
     */
    public static function parents(): array
    {
        $parents = [];
        foreach (self::cases() as $ability) {
            if ($ability->isParent()) {
                $parents[] = $ability;
            }
        }

        return $parents;
    }

    /**
     * サブ Ability のみ
     *
     * @return list<self>
     */
    public static function subs(): array
    {
        $subs = [];
        foreach (self::cases() as $ability) {
            if ($ability->isSub()) {
                $subs[] = $ability;
            }
        }

        return $subs;
    }

    /**
     * ability の全 slug 一覧
     *
     * @return list<string>
     */
    public static function slugValues(): array
    {
        return array_map(static fn (self $a): string => $a->value, self::cases());
    }

    /**
     * 「記事周辺」に属する ability（編集者に付与する範囲。親のみ）
     *
     * @return list<self>
     */
    public static function editorSet(): array
    {
        return [
            self::ArticlesManage,
            self::PagesManage,
            self::TopManage,
            self::MediaManage,
            self::TaxonomyManage,
        ];
    }
}
