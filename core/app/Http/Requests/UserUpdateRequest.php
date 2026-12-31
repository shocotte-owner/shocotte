<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\User;
use App\Support\ApiCase;
use Illuminate\Validation\Rule;

/**
 * ユーザー更新の入力検証
 *
 * name は nullable（空文字は null）。changePassword が true のときのみ password を必須（min:8 + confirmed）
 * false / 未送信時は password 未指定として既存ハッシュを維持する。
 * roleId は roles.id（builtin もカスタムも）。文字列 role は受けない
 */
class UserUpdateRequest extends ApiFormRequest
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
        return ['name', 'email', 'role_id', 'login_disabled', 'change_password', 'password', 'password_confirmation'];
    }

    /**
     * 空文字の name / password は null（未設定）として扱う
     */
    protected function prepareForValidation(): void
    {
        $patch = [];

        foreach (['name', 'password', 'passwordConfirmation'] as $key) {
            if ($this->input($key) === '') {
                $patch[$key] = null;
            }
        }

        if ($patch !== []) {
            $this->merge($patch);
        }

        $wire = $this->all();
        $keys = $this->wireInputKeys();
        $mapped = ApiCase::mapModelInput($wire, $keys);

        foreach ($keys as $snake) {
            unset($wire[$snake]);
        }

        $this->replace([...$wire, ...$mapped]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $user = $this->route('user');
        $userId = $user instanceof User ? $user->id : null;

        return [
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'email', Rule::unique(User::class, 'email')->ignore($userId)],
            'role_id' => ['required', 'integer', Rule::exists('roles', 'id')],
            'login_disabled' => ['sometimes', 'boolean'],
            'change_password' => ['sometimes', 'boolean'],
            'password' => [
                Rule::requiredIf(fn (): bool => $this->boolean('change_password')),
                'sometimes',
                'nullable',
                'string',
                'min:8',
                'confirmed',
            ],
        ];
    }
}
