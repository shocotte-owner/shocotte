<?php

declare(strict_types=1);

namespace App\Support;

use App\Domain\Content\Exceptions\ContentUpdateConflict;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Throwable;

/**
 * 記事・固定ページ更新の楽観ロック（Wire updatedAt）
 */
final class ContentOptimisticLock
{
    /**
     * Resource 用に updated_at を ISO8601 文字列にする
     *
     * @param  CarbonInterface|null $updatedAt モデルの updated_at
     */
    public static function toWire(?CarbonInterface $updatedAt): ?string
    {
        return $updatedAt?->toIso8601String();
    }

    /**
     * 属性配列から updated_at を取り出し除去する
     *
     * @param  array<string, mixed> $attributes 検証済み属性（参照で除去）
     */
    public static function pullClientUpdatedAt(array &$attributes): string
    {
        $raw = $attributes['updated_at'] ?? null;
        unset($attributes['updated_at']);

        if (! is_string($raw) || $raw === '') {
            throw new ContentUpdateConflict;
        }

        return $raw;
    }

    /**
     * クライアントの updatedAt が現在値と秒単位で一致することを要求する
     *
     * @param  CarbonInterface|null $current         DB の updated_at
     * @param  string               $clientUpdatedAt Wire の updatedAt
     *
     * @throws ContentUpdateConflict 不一致・解析不能のとき
     */
    public static function assertMatches(?CarbonInterface $current, string $clientUpdatedAt): void
    {
        if ($current === null) {
            throw new ContentUpdateConflict;
        }

        try {
            $expected = CarbonImmutable::parse($clientUpdatedAt);
        } catch (Throwable) {
            throw new ContentUpdateConflict;
        }

        if ($current->getTimestamp() !== $expected->getTimestamp()) {
            throw new ContentUpdateConflict;
        }
    }

    /**
     * 競合時の 409 JSON 本体
     *
     * @return array{message: string}
     */
    public static function conflictPayload(): array
    {
        return [
            'message' => __('admin.errors.content_update_conflict'),
        ];
    }
}
