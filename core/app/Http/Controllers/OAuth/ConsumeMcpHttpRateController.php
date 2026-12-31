<?php

declare(strict_types=1);

namespace App\Http\Controllers\OAuth;

use App\Domain\McpOAuth\Actions\ConsumeMcpHttpRate;
use App\Http\Requests\OAuth\ConsumeMcpHttpRateRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

/**
 * MCP HTTP 入口／Tool の回数枠消費
 */
readonly class ConsumeMcpHttpRateController
{
    /**
     * @param ConsumeMcpHttpRate $consumeRate 消費 Action
     */
    public function __construct(
        private ConsumeMcpHttpRate $consumeRate,
    ) {}

    /**
     * Authorization Bearer・kind・resource で枠を 1 消費する
     *
     * @param ConsumeMcpHttpRateRequest $request 消費要求
     */
    public function __invoke(ConsumeMcpHttpRateRequest $request): JsonResponse|Response
    {
        $result = $this->consumeRate->handle(
            $request->rateKind(),
            $this->bearerToken($request->header('Authorization')),
            $request->string('resource')->toString(),
            $request->ip(),
        );

        if ($result->allowed) {
            return response()->noContent();
        }

        if ($result->hasErrorBody()) {
            return response()->json($result->errorBody, $result->status);
        }

        return response()->json(['error' => 'rate_limited'], $result->status);
    }

    /**
     * Authorization ヘッダーから Bearer を取り出す
     *
     * @param string|null $header Authorization
     */
    private function bearerToken(?string $header): ?string
    {
        if ($header === null || $header === '') {
            return null;
        }

        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $matches) !== 1) {
            return null;
        }

        return $matches[1];
    }
}
