<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Services;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

/**
 * 操作履歴の書き込み
 */
final class ActivityLogWriteService
{
    /**
     * 操作履歴を 1 件記録する
     *
     * subject の主キーが整数でない場合（例: Module の key）は morph 列に書かず null にする
     * 識別子は呼び出し側が context に載せる。クライアント IP も呼び出し側が渡す
     *
     * @param  string               $action   操作識別子（例: page.created）
     * @param  Model|null           $subject  操作対象モデル
     * @param  array<string, mixed> $context  追加コンテキスト
     * @param  integer|null         $actorId  操作者ID。未指定時は現在の認証ユーザー
     * @param  string|null          $clientIp クライアント IP（context に ip が無いときだけ載せる）
     */
    public function log(
        string $action,
        ?Model $subject = null,
        array $context = [],
        ?int $actorId = null,
        ?string $clientIp = null,
    ): void {
        if ($clientIp !== null && $clientIp !== '' && ! array_key_exists('ip', $context)) {
            $context['ip'] = $clientIp;
        }

        [$subjectType, $subjectId] = $this->resolveSubjectMorph($subject);

        ActivityLog::query()->create([
            'user_id' => $actorId ?? Auth::id(),
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'context' => $context === [] ? null : $context,
        ]);
    }

    /**
     * activity_logs.subject_id（unsignedBigInteger）に載せられる主キーだけ morph にする
     *
     * @param  Model|null $subject 操作対象
     * @return array{0: string|null, 1: int|null}
     */
    private function resolveSubjectMorph(?Model $subject): array
    {
        if ($subject === null) {
            return [null, null];
        }

        $key = $subject->getKey();
        if (! is_int($key) && ! (is_string($key) && preg_match('/^\d+$/', $key) === 1)) {
            return [null, null];
        }

        return [$subject->getMorphClass(), (int) $key];
    }
}
