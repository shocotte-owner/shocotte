<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\User;

/**
 * 認可ゲート契約
 *
 * API・ミドルウェアはこの契約だけに依存する。モジュールの有無で分岐せず、
 * バインドされた実装（standard=FixedRoleGate / authority=RbacGate）が ability を解決する
 */
interface AuthorizationGate
{
    /**
     * 指定ユーザが ability を行使できるか
     *
     * @param  User|null $user    判定対象ユーザ.
     * @param  string    $ability App\Enums\Ability の value（slug）.
     */
    public function can(?User $user, string $ability): bool;

    /**
     * 指定ユーザが持つ ability の slug 一覧
     *
     * フロント（Next 管理画面）へ渡す `abilities` の正となる。未ログインや
     * バックエンド外のユーザは空配列を返す
     *
     * @param  User|null $user 判定対象ユーザ.
     * @return list<string>
     */
    public function abilitiesFor(?User $user): array;
}
