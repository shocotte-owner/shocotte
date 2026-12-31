<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * ユーザー新規作成の入力検証
 *
 * roleId は roles.id（builtin もカスタムも）。文字列 role は受けない
 */
class UserStoreRequest extends ApiFormRequest
{
    /**
     * リクエスト認可
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return class-string<User>
     */
    protected function modelClass(): string
    {
        return User::class;
    }

    /**
     * このリクエストだけ変換キーを上書きする
     *
     * @return list<string>|null
     */
    protected function wireInputKeyOverride(): ?array
    {
        return ['name', 'email', 'password', 'role_id'];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', Rule::unique(User::class, 'email')],
            'password' => ['required', 'string', 'min:8'],
            'role_id' => ['required', 'integer', Rule::exists('roles', 'id')],
        ];
    }
}
