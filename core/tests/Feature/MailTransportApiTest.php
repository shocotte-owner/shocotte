<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * メール送信経路の認証キーが API に出ないこと
 */
final class MailTransportApiTest extends TestCase
{
    use RefreshDatabase;

    /** 公開設定に配信認証キーが無い */
    public function test_public_settings_omit_mail_transport_secrets(): void
    {
        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonMissingPath('mailgunSecret')
            ->assertJsonMissingPath('mailgunDomain')
            ->assertJsonMissingPath('postmarkApiKey')
            ->assertJsonMissingPath('resendApiKey')
            ->assertJsonMissingPath('awsSecretAccessKey');
    }

    /** 管理設定一覧に配信認証キーが無い */
    public function test_admin_settings_omit_mail_transport_keys(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $keys = collect($this->getJson('/api/admin/settings')->assertOk()->json())
            ->pluck('key')
            ->all();

        foreach ([
            'mailgun_secret',
            'mailgunSecret',
            'mailgun_domain',
            'mailgunDomain',
            'postmark_api_key',
            'postmarkApiKey',
            'resend_api_key',
            'resendApiKey',
            'aws_secret_access_key',
            'awsSecretAccessKey',
        ] as $key) {
            self::assertNotContains($key, $keys, $key);
        }
    }
}
