<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Gates;

use App\Contracts\AuthorizationGate;
use App\Domain\Authorization\Services\AbilityGrantEvaluator;
use App\Enums\Ability;
use App\Enums\RoleSlug;
use App\Models\User;

/**
 * CMS 基本（3 ロール固定）の認可ゲート
 *
 * DB の権限マスタを一切参照せず、roles.slug が RoleSlug の 3 値のときだけ
 * ロール→ability を解決する
 * - admin    … すべての ability
 * - editor   … 記事周辺（Ability::editorSet）のみ
 * - customer … 管理 ability なし（訪問者）
 * - それ以外の slug … ability 空
 *
 * サブは親必須（AbilityGrantEvaluator）
 *
 * `rbac` モジュール有効時は RbacGate に差し替わる
 */
final class FixedRoleGate implements AuthorizationGate
{
    /**
     * @param  AbilityGrantEvaluator $grantEvaluator 親必須の解釈
     */
    public function __construct(
        private AbilityGrantEvaluator $grantEvaluator,
    ) {}

    /**
     * ability 行使可否の判定
     *
     * @param  User|null $user    対象ユーザ.
     * @param  string    $ability App\Enums\Ability の value（slug）.
     */
    public function can(?User $user, string $ability): bool
    {
        return $this->grantEvaluator->allows($this->rawAbilitiesFor($user), $ability);
    }

    /**
     * ユーザが持つ ability 一覧
     *
     * @param  User|null $user 対象ユーザ.
     * @return list<string>
     */
    public function abilitiesFor(?User $user): array
    {
        return $this->grantEvaluator->effective($this->rawAbilitiesFor($user));
    }

    /**
     * 親必須適用前の付与一覧
     *
     * @param  User|null $user 対象ユーザ.
     * @return list<string>
     */
    private function rawAbilitiesFor(?User $user): array
    {
        if ($user === null) {
            return [];
        }

        $roleSlug = RoleSlug::tryFrom($user->assignedRoleSlug() ?? '');

        return match ($roleSlug) {
            RoleSlug::Admin => Ability::slugValues(),
            RoleSlug::Editor => array_map(
                static fn (Ability $a): string => $a->value,
                Ability::editorSet(),
            ),
            default => [],
        };
    }
}
