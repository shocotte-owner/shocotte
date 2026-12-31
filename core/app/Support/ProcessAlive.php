<?php

declare(strict_types=1);

namespace App\Support;

/**
 * OS 上でプロセスが生存しているかを判定する
 */
final class ProcessAlive
{
    /**
     * プロセスが生存しているか
     *
     * @param  integer $pid プロセス ID
     */
    public static function isRunning(int $pid): bool
    {
        if ($pid <= 0) {
            return false;
        }

        if (function_exists('posix_kill')) {
            return posix_kill($pid, 0);
        }

        return is_readable("/proc/{$pid}/stat");
    }
}
