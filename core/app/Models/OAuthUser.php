<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Passport\Contracts\OAuthenticatable;
use Laravel\Passport\HasApiTokens;

/**
 * OAuth アクセストークンで認証するバックエンド利用者
 *
 * 管理画面の Sanctum 認証と Passport の現在トークン型を分離するため、
 * 同じ users テーブルを Passport 専用 provider から参照する
 */
class OAuthUser extends Authenticatable implements OAuthenticatable
{
    use HasApiTokens, SoftDeletes;

    /** @var string */
    protected $table = 'users';
}
