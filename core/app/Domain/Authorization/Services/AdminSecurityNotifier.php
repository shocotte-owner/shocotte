<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Models\User;
use App\Notifications\AdminSecurityChangedNotification;
use Throwable;

/** 本人への認証変更通知を送り、送信失敗で確定済みの変更を戻さない */
final readonly class AdminSecurityNotifier
{
    /**
     * @param ActivityLogWriteService $log 操作履歴
     */
    public function __construct(private ActivityLogWriteService $log) {}

    /**
     * @param User        $actor    本人
     * @param string      $notice   通知種別
     * @param string|null $clientIp 接続元
     */
    public function send(User $actor, string $notice, ?string $clientIp): void
    {
        $locale = $actor->admin_locale ?: (string) config('app.locale');
        try {
            $actor->notify(new AdminSecurityChangedNotification($locale, $notice));
        } catch (Throwable $exception) {
            report($exception);
            $this->log->log('admin.two_factor.notification_failed', $actor, ['notice' => $notice], $actor->id, $clientIp);
        }
    }
}
