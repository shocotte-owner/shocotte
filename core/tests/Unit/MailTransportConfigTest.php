<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\SiteSettings;
use Tests\TestCase;

/**
 * メール送信経路（Laravel mailer）の設定契約
 */
final class MailTransportConfigTest extends TestCase
{
    /**
     * 計画の経路名が mailers に揃っている
     */
    public function test_mail_config_exposes_planned_mailers(): void
    {
        $mailers = config('mail.mailers');
        self::assertIsArray($mailers);

        foreach ([
            'smtp',
            'mailgun',
            'ses',
            'ses-v2',
            'postmark',
            'resend',
            'sendmail',
            'log',
            'array',
            'failover',
            'roundrobin',
        ] as $name) {
            self::assertArrayHasKey($name, $mailers, $name);
            self::assertSame($name, $mailers[$name]['transport'] ?? null);
        }
    }

    /**
     * failover は smtp の次に log へ落とす
     */
    public function test_failover_mailer_falls_back_to_log(): void
    {
        $failover = config('mail.mailers.failover');
        self::assertIsArray($failover);
        self::assertSame('failover', $failover['transport'] ?? null);
        self::assertSame(['smtp', 'log'], $failover['mailers'] ?? null);
    }

    /**
     * HTTP 配信の認証キーは services のみ（site_settings に無い）
     */
    public function test_http_mail_credentials_live_in_services_not_site_settings(): void
    {
        foreach (['mailgun', 'postmark', 'ses', 'resend'] as $service) {
            self::assertIsArray(config('services.'.$service), $service);
        }

        self::assertArrayHasKey('domain', config('services.mailgun'));
        self::assertArrayHasKey('secret', config('services.mailgun'));
        self::assertArrayHasKey('token', config('services.postmark'));
        self::assertArrayHasKey('key', config('services.ses'));
        self::assertArrayHasKey('secret', config('services.ses'));
        self::assertArrayHasKey('key', config('services.resend'));

        $definitions = SiteSettings::definitions();
        self::assertArrayNotHasKey('mailgun_secret', $definitions);
        self::assertArrayNotHasKey('postmark_api_key', $definitions);
        self::assertArrayNotHasKey('aws_secret_access_key', $definitions);
        self::assertArrayNotHasKey('resend_api_key', $definitions);
    }
}
