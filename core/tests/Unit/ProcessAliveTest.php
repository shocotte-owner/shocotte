<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ProcessAlive;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** ProcessAlive の単体テスト */
final class ProcessAliveTest extends TestCase
{
    /** 無効 PID は非生存 */
    #[Test]
    public function test_invalid_pid_is_not_running(): void
    {
        $this->assertFalse(ProcessAlive::isRunning(0));
        $this->assertFalse(ProcessAlive::isRunning(-1));
    }

    /** 存在しない PID は非生存 */
    #[Test]
    public function test_missing_pid_is_not_running(): void
    {
        $this->assertFalse(ProcessAlive::isRunning(999999));
    }
}
