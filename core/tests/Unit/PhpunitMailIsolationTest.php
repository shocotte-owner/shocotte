<?php

declare(strict_types=1);

namespace Tests\Unit;

use Tests\TestCase;

/**
 * PHPUnit のメール隔離（開発 .env の smtp を拾わない）
 */
final class PhpunitMailIsolationTest extends TestCase
{
    /** MAIL_MAILER は array（mailpit 等の外部 SMTP に依存しない） */
    public function test_mail_default_mailer_is_array(): void
    {
        self::assertSame('array', config('mail.default'));
    }
}
