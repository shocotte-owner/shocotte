<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\RevokeOAuthToken;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * RFC 7009 token revocation endpoint
 */
readonly class RevokeTokenController
{
    /**
     * @param RevokeOAuthToken $revokeToken Revocation Action
     */
    public function __construct(private RevokeOAuthToken $revokeToken) {}

    /**
     * 提示 token が属する grant を失効する
     *
     * @param Request $request Revocation 要求
     */
    public function revoke(Request $request): SymfonyResponse
    {
        $hint = $request->input('token_type_hint');
        $result = $this->revokeToken->handle(
            $this->optionalString($request->input('token')),
            $this->optionalString($request->input('client_id')),
            is_string($hint) && $hint !== '' ? $hint : null,
        );

        if ($result->hasErrorBody()) {
            return response()->json($result->errorBody(), $result->status);
        }

        return new Response('', $result->status);
    }

    /**
     * スカラー入力を trim 済み文字列または null にする
     *
     * @param mixed $value 入力値
     */
    private function optionalString(mixed $value): ?string
    {
        if (! is_scalar($value)) {
            return null;
        }

        $string = trim((string) $value);

        return $string === '' ? null : $string;
    }
}
